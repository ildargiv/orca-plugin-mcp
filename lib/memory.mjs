// Local, opt-out memory for the agent.
// Stored as plain JSON at ~/.orca-plugin-mcp/memory.json
// (override with ORCA_PLUGIN_MCP_HOME, disable with ORCA_PLUGIN_MCP_NO_MEMORY=1).
//
// Design goals: human-readable, inspectable, exportable, race-safe (lock file +
// atomic rename), bounded (events capped) and never able to break a tool call.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const MEMORY_VERSION = 1;
const MAX_EVENTS = 200;
const MAX_KEY_LENGTH = 200;
const MAX_FACT_BYTES = 64 * 1024;
const MAX_FACTS = 1000;
const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
const LOCK_STALE_MS = 15000;
const LOCK_TIMEOUT_MS = 5000;

export function memoryDir() {
  return process.env.ORCA_PLUGIN_MCP_HOME || path.join(os.homedir(), ".orca-plugin-mcp");
}

export function memoryFile() {
  return path.join(memoryDir(), "memory.json");
}

export function memoryEnabled() {
  return process.env.ORCA_PLUGIN_MCP_NO_MEMORY !== "1";
}

function nowIso() {
  return new Date().toISOString();
}

function checkFactInput(key, value) {
  if (String(key).length > MAX_KEY_LENGTH) {
    throw new Error(`Fact key is too long (${String(key).length} chars, max ${MAX_KEY_LENGTH})`);
  }
  if (value !== undefined) {
    const size = Buffer.byteLength(JSON.stringify(value) ?? "");
    if (size > MAX_FACT_BYTES) throw new Error(`Fact value is too large (${size} bytes, max ${MAX_FACT_BYTES})`);
  }
}

function emptyMemory() {
  return {
    version: MEMORY_VERSION,
    created: nowIso(),
    updated: nowIso(),
    defaults: {},
    facts: {},
    events: [],
    stats: { calls: 0 },
  };
}

function normalizeMemory(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("memory must be a JSON object");
  const m = { ...emptyMemory(), ...raw };
  m.version = MEMORY_VERSION;
  if (!m.defaults || typeof m.defaults !== "object" || Array.isArray(m.defaults)) m.defaults = {};
  if (!m.facts || typeof m.facts !== "object" || Array.isArray(m.facts)) m.facts = {};
  if (!Array.isArray(m.events)) m.events = [];
  if (!m.stats || typeof m.stats !== "object" || Array.isArray(m.stats)) m.stats = { calls: 0 };
  return m;
}

function loadMemory() {
  const file = memoryFile();
  if (!fs.existsSync(file)) return emptyMemory();
  const text = fs.readFileSync(file, "utf8");
  try {
    return normalizeMemory(JSON.parse(text));
  } catch (err) {
    // Never lose data silently: keep the corrupt file and start fresh.
    const backup = `${file}.corrupt-${Date.now()}`;
    try {
      fs.renameSync(file, backup);
    } catch {
      // if the backup rename fails, leave the file alone and report the error
      throw new Error(`Cannot read memory file ${file}: ${err.message}`);
    }
    const fresh = emptyMemory();
    fresh.lastRepair = { at: nowIso(), backup, error: err.message };
    return fresh;
  }
}

function saveMemory(m) {
  fs.mkdirSync(memoryDir(), { recursive: true });
  m.updated = nowIso();
  const file = memoryFile();
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(m, null, 2) + "\n", "utf8");
  fs.renameSync(tmp, file);
}

async function withLock(fn) {
  fs.mkdirSync(memoryDir(), { recursive: true });
  const lock = path.join(memoryDir(), "memory.lock");
  const start = Date.now();
  let fd = null;
  while (fd === null) {
    try {
      fd = fs.openSync(lock, "wx");
      fs.writeSync(fd, String(process.pid));
      fs.closeSync(fd);
    } catch (err) {
      if (err.code !== "EEXIST") throw err;
      try {
        const st = fs.statSync(lock);
        if (Date.now() - st.mtimeMs > LOCK_STALE_MS) {
          fs.unlinkSync(lock);
          continue;
        }
      } catch {
        // lock disappeared between checks; retry
      }
      if (Date.now() - start > LOCK_TIMEOUT_MS) {
        throw new Error(`Memory store is busy (${lock}). Remove the file if no other agent is running.`);
      }
      await new Promise((resolve) => setTimeout(resolve, 40));
    }
  }
  try {
    return fn();
  } finally {
    try {
      fs.unlinkSync(lock);
    } catch {
      // already gone
    }
  }
}

async function withMemory(mutator) {
  if (!memoryEnabled()) return { disabled: true };
  return withLock(() => {
    const m = loadMemory();
    const result = mutator(m);
    m.stats.calls = (m.stats.calls || 0) + 1;
    saveMemory(m);
    return result;
  });
}

// ------------------------------------------------------------------ reads

export function memoryStatus() {
  const enabled = memoryEnabled();
  const file = memoryFile();
  const exists = fs.existsSync(file);
  const status = {
    enabled,
    file,
    exists,
    size: exists ? fs.statSync(file).size : 0,
    env: {
      ORCA_PLUGIN_MCP_HOME: process.env.ORCA_PLUGIN_MCP_HOME || null,
      ORCA_PLUGIN_MCP_NO_MEMORY: process.env.ORCA_PLUGIN_MCP_NO_MEMORY || null,
    },
  };
  if (!exists) return status;
  const m = loadMemory();
  return {
    ...status,
    version: m.version,
    created: m.created,
    updated: m.updated,
    defaults: m.defaults,
    factCount: Object.keys(m.facts).length,
    eventCount: m.events.length,
    stats: m.stats,
    ...(m.lastRepair ? { lastRepair: m.lastRepair } : {}),
  };
}

export function memoryGet({ section = "all", key = "" } = {}) {
  const m = loadMemory();
  if (key) {
    if (Object.prototype.hasOwnProperty.call(m.facts, key)) return { key, section: "facts", value: m.facts[key] };
    if (Object.prototype.hasOwnProperty.call(m.defaults, key)) return { key, section: "defaults", value: m.defaults[key] };
    return { key, found: false };
  }
  if (section === "defaults") return m.defaults;
  if (section === "facts") return m.facts;
  if (section === "events") return m.events;
  if (section === "stats") return m.stats;
  return {
    defaults: m.defaults,
    facts: m.facts,
    events: m.events.slice(-20),
    stats: m.stats,
    ...(m.lastRepair ? { lastRepair: m.lastRepair } : {}),
  };
}

export function memorySearch({ query = "", limit = 20 } = {}) {
  const m = loadMemory();
  const q = String(query).trim().toLowerCase();
  const max = Math.max(1, Math.min(200, Math.floor(Number(limit)) || 20));

  let facts = Object.entries(m.facts).map(([key, fact]) => ({ key, ...fact }));
  if (q) facts = facts.filter((f) => [f.key, JSON.stringify(f)].join(" ").toLowerCase().includes(q));
  facts.sort((a, b) => String(b.updated || "").localeCompare(String(a.updated || "")));

  const events = [];
  for (let i = m.events.length - 1; i >= 0 && events.length < max; i--) {
    const event = m.events[i];
    if (!q || JSON.stringify(event).toLowerCase().includes(q)) events.push(event);
  }
  return { query: q, facts: facts.slice(0, max), events };
}

export function memoryExport({ file } = {}) {
  if (!file) throw new Error("`file` is required: where to write the exported memory JSON");
  const target = path.resolve(file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(loadMemory(), null, 2) + "\n", "utf8");
  return { exported: target, bytes: fs.statSync(target).size };
}

// ---------------------------------------------------------------- writes

function splitPath(p) {
  const parts = String(p).split(".").filter(Boolean);
  if (parts[0] === "defaults" || parts[0] === "facts") {
    return { section: parts[0], key: parts.slice(1).join(".") };
  }
  return { section: "facts", key: parts.join(".") };
}

export async function memorySet({ path: dotted, value } = {}) {
  if (!dotted) throw new Error("`path` is required, e.g. defaults.dataDir or facts.petg.supportGap");
  if (value === undefined) throw new Error("`value` is required");
  const { section, key } = splitPath(dotted);
  if (!key) throw new Error("`path` must name a key after defaults./facts.");
  checkFactInput(key, value);
  return withMemory((m) => {
    if (section === "defaults") {
      m.defaults[key] = value;
      return { ok: true, path: `defaults.${key}`, value };
    }
    if (!m.facts[key] && Object.keys(m.facts).length >= MAX_FACTS) {
      throw new Error(`Memory already holds ${MAX_FACTS} facts; forget some before adding more`);
    }
    const prev = m.facts[key] || {};
    m.facts[key] = {
      value,
      notes: Array.isArray(prev.notes) ? prev.notes : [],
      tags: Array.isArray(prev.tags) ? prev.tags : [],
      ...(prev.source ? { source: prev.source } : {}),
      created: prev.created || nowIso(),
      updated: nowIso(),
    };
    return { ok: true, path: `facts.${key}`, fact: m.facts[key] };
  });
}

export async function memoryLearn({ key, value, notes = [], tags = [], source = "" } = {}) {
  if (!key) throw new Error("`key` is required");
  checkFactInput(key, value);
  const noteList = (Array.isArray(notes) ? notes : [notes]).map((n) => String(n).trim()).filter(Boolean);
  const tagList = (Array.isArray(tags) ? tags : [tags]).map((n) => String(n).trim().toLowerCase()).filter(Boolean);
  return withMemory((m) => {
    if (!m.facts[key] && Object.keys(m.facts).length >= MAX_FACTS) {
      throw new Error(`Memory already holds ${MAX_FACTS} facts; forget some before adding more`);
    }
    const prev = m.facts[key] || { notes: [], tags: [], created: nowIso() };
    const next = {
      ...(prev.value !== undefined ? { value: prev.value } : {}),
      ...(value !== undefined ? { value } : {}),
      notes: [...new Set([...(prev.notes || []), ...noteList])],
      tags: [...new Set([...(prev.tags || []), ...tagList])],
      ...(source ? { source } : prev.source ? { source: prev.source } : {}),
      created: prev.created || nowIso(),
      updated: nowIso(),
    };
    m.facts[key] = next;
    return { ok: true, key, fact: next };
  });
}

export async function memoryForget({ key = "", section = "facts", confirm = false } = {}) {
  return withMemory((m) => {
    if (key) {
      if (Object.prototype.hasOwnProperty.call(m.facts, key)) {
        delete m.facts[key];
        return { removed: 1, key, section: "facts" };
      }
      if (Object.prototype.hasOwnProperty.call(m.defaults, key)) {
        delete m.defaults[key];
        return { removed: 1, key, section: "defaults" };
      }
      return { removed: 0, key };
    }
    if (section === "all") {
      if (!confirm) throw new Error("Forgetting everything requires confirm: true");
      const removed = Object.keys(m.facts).length + Object.keys(m.defaults).length + m.events.length;
      m.facts = {};
      m.defaults = {};
      m.events = [];
      return { removed, section: "all" };
    }
    if (section === "facts" || section === "defaults" || section === "events") {
      const target = m[section];
      const removed = Array.isArray(target) ? target.length : Object.keys(target).length;
      m[section] = Array.isArray(target) ? [] : {};
      return { removed, section };
    }
    throw new Error(`Unknown section: ${section}. Use facts, defaults, events or all.`);
  });
}

export async function memoryImport({ file, merge = true, confirm = false } = {}) {
  if (!file) throw new Error("`file` is required: the memory JSON to import");
  if (!merge && !confirm) throw new Error("Replacing the whole memory requires confirm: true (use merge: true to keep existing entries)");
  const target = path.resolve(file);
  const size = fs.statSync(target).size;
  if (size > MAX_IMPORT_BYTES) throw new Error(`Import file is too large (${size} bytes, max ${MAX_IMPORT_BYTES})`);
  const incoming = normalizeMemory(JSON.parse(fs.readFileSync(target, "utf8")));
  return withMemory((m) => {
    if (merge) {
      Object.assign(m.defaults, incoming.defaults);
      Object.assign(m.facts, incoming.facts);
      if (Object.keys(m.facts).length > MAX_FACTS) throw new Error(`Import would exceed the fact limit (${MAX_FACTS})`);
      m.events = [...m.events, ...incoming.events].slice(-MAX_EVENTS);
      m.stats = { ...m.stats, ...incoming.stats };
      return {
        ok: true,
        merged: true,
        facts: Object.keys(incoming.facts).length,
        defaults: Object.keys(incoming.defaults).length,
        events: incoming.events.length,
      };
    }
    const created = m.created;
    Object.assign(m, incoming, { created });
    if (Object.keys(m.facts).length > MAX_FACTS) throw new Error(`Import would exceed the fact limit (${MAX_FACTS})`);
    return { ok: true, merged: false, facts: Object.keys(m.facts).length };
  });
}

/** Append an event to the memory log. Never throws: memory must not break a tool. */
export async function memoryLogEvent({ tool, summary = "", data = null } = {}) {
  if (!memoryEnabled()) return { logged: false, disabled: true };
  try {
    return await withMemory((m) => {
      m.events.push({
        ts: nowIso(),
        tool: String(tool || "tool"),
        summary: String(summary || ""),
        ...(data !== null && data !== undefined ? { data } : {}),
      });
      if (m.events.length > MAX_EVENTS) m.events = m.events.slice(-MAX_EVENTS);
      return { logged: true };
    });
  } catch (err) {
    return { logged: false, error: err.message };
  }
}
