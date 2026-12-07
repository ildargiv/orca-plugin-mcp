#!/usr/bin/env node
// orca-plugin-mcp - MCP server for OrcaSlicer 2.5+ plugins.
// Zero dependencies: JSON-RPC 2.0 over stdio, newline-delimited.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TOOLS, HANDLERS } from "./lib/tools.mjs";

const SUPPORTED_PROTOCOLS = ["2024-11-05", "2025-03-26", "2025-06-18"];
const LATEST_PROTOCOL = SUPPORTED_PROTOCOLS[SUPPORTED_PROTOCOLS.length - 1];
const SERVER_NAME = "orca-plugin-mcp";

function readVersion() {
  try {
    const here = path.dirname(fileURLToPath(import.meta.url));
    const pkg = JSON.parse(fs.readFileSync(path.join(here, "package.json"), "utf8"));
    return pkg.version || "0.1.0";
  } catch {
    return "0.1.0";
  }
}
const VERSION = readVersion();

function log(...args) {
  process.stderr.write(args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ") + "\n");
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

function textResult(value, { isError = false } = {}) {
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return { content: [{ type: "text", text }], ...(isError ? { isError: true } : {}) };
}

async function handleRequest(msg) {
  const { id, method, params } = msg;
  if (method === "initialize") {
    const requested = params?.protocolVersion;
    return {
      protocolVersion: SUPPORTED_PROTOCOLS.includes(requested) ? requested : LATEST_PROTOCOL,
      capabilities: { tools: {} },
      serverInfo: { name: SERVER_NAME, version: VERSION },
      instructions:
        "OrcaSlicer plugin manager. Start with orca_paths to locate plugin folders, " +
        "orca_plugin_types to see what plugins can do in this OrcaSlicer version, and " +
        "orca_plugins_list to see what is installed. Destructive actions require confirm: true. " +
        "Memory is local at ~/.orca-plugin-mcp (disable with ORCA_PLUGIN_MCP_NO_MEMORY=1).",
    };
  }
  if (method === "ping") return {};
  if (method === "tools/list") return { tools: TOOLS };
  if (method === "tools/call") {
    const name = params?.name;
    const handler = HANDLERS[name];
    if (!handler) {
      return textResult(`Unknown tool: ${name}. Available: ${Object.keys(HANDLERS).join(", ")}`, { isError: true });
    }
    try {
      const result = await handler(params?.arguments || {});
      return textResult(result);
    } catch (err) {
      log("tool error:", name, err?.stack || err);
      return textResult(`${name} failed: ${err?.message || err}`, { isError: true });
    }
  }
  return { __error: { code: -32601, message: `Method not found: ${method}` } };
}

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", async (chunk) => {
  buffer += chunk;
  let index;
  while ((index = buffer.indexOf("\n")) >= 0) {
    const line = buffer.slice(0, index).trim();
    buffer = buffer.slice(index + 1);
    if (!line) continue;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      log("Ignoring malformed JSON-RPC line");
      continue;
    }
    if (!msg || typeof msg !== "object") continue;
    if (msg.method === undefined) continue; // response or notification from the client
    if (msg.id === undefined) {
      // Notification: initialized, cancelled, progress... nothing to answer.
      continue;
    }
    try {
      const result = await handleRequest(msg);
      if (result && result.__error) send({ jsonrpc: "2.0", id: msg.id, error: result.__error });
      else send({ jsonrpc: "2.0", id: msg.id, result });
    } catch (err) {
      log("request error:", err?.stack || err);
      send({ jsonrpc: "2.0", id: msg.id, error: { code: -32603, message: String(err?.message || err) } });
    }
  }
});

process.stdin.on("end", () => process.exit(0));
log(`${SERVER_NAME} ${VERSION} ready`);
