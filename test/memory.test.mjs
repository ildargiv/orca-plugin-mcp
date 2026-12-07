import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  memoryEnabled,
  memoryExport,
  memoryFile,
  memoryForget,
  memoryGet,
  memoryImport,
  memoryLearn,
  memoryLogEvent,
  memorySearch,
  memorySet,
  memoryStatus,
} from "../lib/memory.mjs";

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orca-plugin-mcp-memory-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function withMemoryHome(t, dir) {
  const prev = process.env.ORCA_PLUGIN_MCP_HOME;
  process.env.ORCA_PLUGIN_MCP_HOME = dir;
  t.after(() => {
    if (prev === undefined) delete process.env.ORCA_PLUGIN_MCP_HOME;
    else process.env.ORCA_PLUGIN_MCP_HOME = prev;
  });
}

test("status on a fresh home", (t) => {
  const home = tempDir(t);
  withMemoryHome(t, home);
  const status = memoryStatus();
  assert.equal(status.enabled, true);
  assert.equal(status.exists, false);
  assert.equal(status.file, path.join(home, "memory.json"));
});

test("learn, get and search facts", async (t) => {
  const home = tempDir(t);
  withMemoryHome(t, home);
  const learned = await memoryLearn({
    key: "ad5x.ifs",
    value: "4 slots",
    notes: ["Slot colours come from the IFS spools"],
    tags: ["ad5x", "multimaterial"],
    source: "printer",
  });
  assert.equal(learned.ok, true);
  assert.equal(learned.fact.value, "4 slots");

  await memoryLearn({ key: "ad5x.ifs", notes: ["Enable IFS on the printer screen"] });
  const got = memoryGet({ key: "ad5x.ifs" });
  assert.equal(got.section, "facts");
  assert.deepEqual(got.value.notes, ["Slot colours come from the IFS spools", "Enable IFS on the printer screen"]);

  const found = memorySearch({ query: "ifs" });
  assert.equal(found.facts.length, 1);
  assert.equal(found.facts[0].key, "ad5x.ifs");

  const missing = memoryGet({ key: "nope" });
  assert.equal(missing.found, false);
});

test("set defaults and forget entries", async (t) => {
  const home = tempDir(t);
  withMemoryHome(t, home);
  await memorySet({ path: "defaults.dataDir", value: "D:/orca" });
  await memoryLearn({ key: "petg.gap", value: 0.26 });
  assert.equal(memoryGet({ section: "defaults" }).dataDir, "D:/orca");

  const one = await memoryForget({ key: "petg.gap" });
  assert.equal(one.removed, 1);
  const rest = await memoryForget({ section: "defaults" });
  assert.equal(rest.removed, 1);
  await assert.rejects(memoryForget({ section: "all" }), /confirm/);
  const all = await memoryForget({ section: "all", confirm: true });
  assert.equal(all.removed, 0);
});

test("events are logged and capped in search", async (t) => {
  const home = tempDir(t);
  withMemoryHome(t, home);
  await memoryLogEvent({ tool: "orca_plugins_install", summary: "Installed Demo", data: { path: "x" } });
  await memoryLogEvent({ tool: "orca_plugins_enable", summary: "Enabled Demo" });
  const events = memoryGet({ section: "events" });
  assert.equal(events.length, 2);
  assert.equal(events[0].tool, "orca_plugins_install");
  const found = memorySearch({ query: "enabled" });
  assert.equal(found.events.length, 1);
});

test("export and import round-trip", async (t) => {
  const home = tempDir(t);
  withMemoryHome(t, home);
  await memoryLearn({ key: "a", value: 1 });
  const backup = path.join(home, "backup.json");
  const exported = memoryExport({ file: backup });
  assert.ok(fs.existsSync(exported.exported));

  const other = tempDir(t);
  process.env.ORCA_PLUGIN_MCP_HOME = other;
  const imported = await memoryImport({ file: backup });
  assert.equal(imported.merged, true);
  assert.equal(imported.facts, 1);
  assert.equal(memoryGet({ key: "a" }).value.value, 1);
});

test("memory can be disabled completely", async (t) => {
  const home = tempDir(t);
  withMemoryHome(t, home);
  const prev = process.env.ORCA_PLUGIN_MCP_NO_MEMORY;
  process.env.ORCA_PLUGIN_MCP_NO_MEMORY = "1";
  t.after(() => {
    if (prev === undefined) delete process.env.ORCA_PLUGIN_MCP_NO_MEMORY;
    else process.env.ORCA_PLUGIN_MCP_NO_MEMORY = prev;
  });
  assert.equal(memoryEnabled(), false);
  const result = await memoryLearn({ key: "x", value: 1 });
  assert.equal(result.disabled, true);
  assert.equal(fs.existsSync(memoryFile()), false);
});

test("a corrupt memory file is backed up instead of lost", (t) => {
  const home = tempDir(t);
  withMemoryHome(t, home);
  fs.writeFileSync(memoryFile(), "{ this is not json");
  const status = memoryStatus();
  assert.equal(status.factCount, 0);
  assert.ok(status.lastRepair);
  assert.ok(fs.existsSync(status.lastRepair.backup));
});

test("import can only replace memory with confirm", async (t) => {
  const home = tempDir(t);
  withMemoryHome(t, home);
  await memoryLearn({ key: "keep", value: 1 });
  const backup = path.join(home, "backup.json");
  memoryExport({ file: backup });
  await assert.rejects(memoryImport({ file: backup, merge: false }), /confirm/);
  const replaced = await memoryImport({ file: backup, merge: false, confirm: true });
  assert.equal(replaced.merged, false);
});
