// End-to-end test: talk to the real MCP server over stdio and exercise every tool.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const SAMPLE_PLUGIN = `# /// script
# requires-python = ">=3.12"
# dependencies = []
#
# [tool.orcaslicer.plugin]
# name = "E2E Sample"
# description = "End-to-end test plugin."
# author = "Test"
# version = "0.0.1"
# ///
import orca


class E2ECapability(orca.script.ScriptPluginCapabilityBase):
    def get_name(self):
        return "E2E Capability"

    def execute(self):
        return orca.ExecutionResult.success("ok")


@orca.plugin
class E2EPlugin(orca.base):
    def register_capabilities(self):
        orca.register_capability(E2ECapability)
`;

function startServer(dataDir) {
  const child = spawn(process.execPath, [path.join(projectRoot, "server.mjs")], {
    cwd: projectRoot,
    env: { ...process.env, ORCA_DATA_DIR: dataDir, ORCA_PLUGIN_MCP_HOME: path.join(dataDir, "memory-home") },
    stdio: ["pipe", "pipe", "pipe"],
  });
  let buffer = "";
  const pending = new Map();
  const stderr = [];
  child.stderr.on("data", (d) => stderr.push(d.toString()));
  child.stdout.on("data", (chunk) => {
    buffer += chunk.toString();
    let i;
    while ((i = buffer.indexOf("\n")) >= 0) {
      const line = buffer.slice(0, i).trim();
      buffer = buffer.slice(i + 1);
      if (!line) continue;
      const msg = JSON.parse(line);
      if (msg.id !== undefined && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    }
  });
  let nextId = 1;
  function request(method, params) {
    const id = nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`Timeout waiting for ${method}`)), 20000);
      pending.set(id, (msg) => {
        clearTimeout(timer);
        if (msg.error) reject(new Error(`${method}: ${msg.error.message}`));
        else resolve(msg.result);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });
  }
  async function callTool(name, args = {}) {
    const result = await request("tools/call", { name, arguments: args });
    const text = result.content?.[0]?.text ?? "";
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
    return { parsed, isError: Boolean(result.isError) };
  }
  function stop() {
    child.stdin.end();
    child.kill();
  }
  return { request, callTool, stop, stderr };
}

test("full MCP session exercises every tool", async (t) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "orca-plugin-mcp-e2e-"));
  const pluginFile = path.join(dataDir, "E2E Sample.py");
  fs.writeFileSync(pluginFile, SAMPLE_PLUGIN);
  const server = startServer(dataDir);
  t.after(() => {
    server.stop();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  const init = await server.request("initialize", { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "e2e", version: "0" } });
  assert.equal(init.serverInfo.name, "orca-plugin-mcp");
  assert.deepEqual(init.capabilities, { tools: {} });

  const tools = (await server.request("tools/list")).tools;
  assert.equal(tools.length, 12);
  assert.deepEqual(
    tools.map((x) => x.name).sort(),
    [
      "orca_knowledge",
      "orca_memory",
      "orca_paths",
      "orca_plugin_types",
      "orca_plugins_enable",
      "orca_plugins_info",
      "orca_plugins_install",
      "orca_plugins_list",
      "orca_plugins_scaffold",
      "orca_plugins_search",
      "orca_plugins_uninstall",
      "orca_plugins_validate",
    ]
  );

  const paths = await server.callTool("orca_paths");
  assert.equal(paths.isError, false);
  assert.equal(paths.parsed.dataDir, dataDir);
  assert.equal(paths.parsed.pluginsDir, path.join(dataDir, "orca_plugins"));

  const empty = await server.callTool("orca_plugins_list");
  assert.equal(empty.parsed.count, 0);

  const knowledge = await server.callTool("orca_knowledge", { topic: "plugin-texture-pack" });
  assert.equal(knowledge.isError, false);
  assert.equal(knowledge.parsed.entries[0].id, "plugin-texture-pack");

  const validated = await server.callTool("orca_plugins_validate", { file: pluginFile, syntaxCheck: false });
  assert.equal(validated.isError, false);
  assert.equal(validated.parsed.ok, true, JSON.stringify(validated.parsed.problems));

  const installed = await server.callTool("orca_plugins_install", { file: pluginFile });
  assert.equal(installed.isError, false, JSON.stringify(installed.parsed));
  assert.equal(installed.parsed.installed, true);
  assert.equal(installed.parsed.enabled, true);

  const listed = await server.callTool("orca_plugins_list", {});
  assert.equal(listed.parsed.count, 1);
  assert.equal(listed.parsed.plugins[0].name, "E2E Sample");

  const types = await server.callTool("orca_plugin_types");
  assert.equal(types.isError, false);
  const scriptType = types.parsed.types.find((x) => x.type === "script");
  assert.equal(scriptType.installedPlugins[0].pluginName, "E2E Sample");

  const info = await server.callTool("orca_plugins_info", { plugin: "E2E Sample" });
  assert.equal(info.isError, false);
  assert.equal(info.parsed.installStateStatus, "readable");
  assert.equal(info.parsed.capabilities[0].name, "E2E Capability");

  const disabled = await server.callTool("orca_plugins_enable", { plugin: "E2E Sample", enabled: false });
  assert.equal(disabled.parsed.enabled, false);

  const capOff = await server.callTool("orca_plugins_enable", { plugin: "E2E Sample", capability: "E2E Capability", enabled: false });
  assert.equal(capOff.parsed.capabilities.find((c) => c.name === "E2E Capability").enabled, false);

  const scaffoldDir = path.join(dataDir, "scaffold");
  const scaffolded = await server.callTool("orca_plugins_scaffold", {
    dir: scaffoldDir,
    name: "Generated Tools",
    description: "Generated in the end-to-end test.",
    author: "E2E",
  });
  assert.equal(scaffolded.isError, false, JSON.stringify(scaffolded.parsed));
  assert.ok(fs.existsSync(scaffolded.parsed.created));
  assert.equal(scaffolded.parsed.validation.ok, true, JSON.stringify(scaffolded.parsed.validation.problems));

  const search = await server.callTool("orca_plugins_search", { query: "test" });
  assert.equal(search.isError, false);
  assert.equal(search.parsed.ok, false);
  assert.equal(search.parsed.needsToken, true);

  const remembered = await server.callTool("orca_memory", {
    action: "learn",
    key: "e2e.fact",
    value: "hello",
    tags: ["e2e"],
  });
  assert.equal(remembered.isError, false);
  assert.equal(remembered.parsed.ok, true);

  const memoryStatus = await server.callTool("orca_memory", { action: "status" });
  assert.equal(memoryStatus.parsed.factCount, 1);

  const memorySearch = await server.callTool("orca_memory", { action: "search", query: "hello" });
  assert.equal(memorySearch.parsed.facts.length, 1);

  const removed = await server.callTool("orca_plugins_uninstall", { plugin: "E2E Sample", confirm: true });
  assert.equal(removed.parsed.removed, true);

  const finalList = await server.callTool("orca_plugins_list", {});
  assert.equal(finalList.parsed.count, 0);

  const guarded = await server.callTool("orca_plugins_uninstall", { plugin: "whatever" });
  assert.equal(guarded.isError, true);
});
