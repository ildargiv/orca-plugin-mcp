import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { parsePythonManifest, parseTomlSubset, inspectPythonSource, discoverCapabilities } from "../lib/manifest.mjs";
import { safeFileName, detectOrcaVersion, primaryInstallation } from "../lib/paths.mjs";
import { knowledgeSearch, knowledgeTopics } from "../lib/knowledge.mjs";
import { readWheelManifest } from "../lib/wheel.mjs";
import {
  installPlugin,
  listPlugins,
  pluginInfo,
  pluginTypesCatalog,
  scaffoldPlugin,
  setPluginEnabled,
  uninstallPlugin,
  validatePluginFile,
} from "../lib/operations.mjs";

const SAMPLE_PLUGIN = `# /// script
# requires-python = ">=3.12"
# dependencies = ["requests==2.32.3", "humanize"]
#
# [tool.orcaslicer.plugin]
# name = "Sample Plugin"
# description = "Appends a note to exported G-code."
# author = "Test Author"
# version = "1.2.3"
# ///
import orca


class NoteCapability(orca.slicing.SlicingPipelineCapabilityBase):
    def get_name(self):
        return "G-code Note"

    def execute(self, ctx):
        return orca.ExecutionResult.success()


@orca.plugin
class SamplePlugin(orca.base):
    def register_capabilities(self):
        orca.register_capability(NoteCapability)
`;

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "orca-plugin-mcp-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function withDataDir(t, dir) {
  const prev = process.env.ORCA_DATA_DIR;
  process.env.ORCA_DATA_DIR = dir;
  t.after(() => {
    if (prev === undefined) delete process.env.ORCA_DATA_DIR;
    else process.env.ORCA_DATA_DIR = prev;
  });
}

function makeZip(entries) {
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const [name, content] of Object.entries(entries)) {
    const data = Buffer.from(content);
    const nameBuf = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 8);
    local.writeUInt32LE(0, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    chunks.push(local, nameBuf, data);
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0, 10);
    cd.writeUInt32LE(0, 16);
    cd.writeUInt32LE(data.length, 20);
    cd.writeUInt32LE(data.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt32LE(offset, 42);
    central.push(cd, nameBuf);
    offset += local.length + nameBuf.length + data.length;
  }
  const cdBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(Object.keys(entries).length, 8);
  eocd.writeUInt16LE(Object.keys(entries).length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, cdBuf, eocd]);
}

test("parseTomlSubset reads dependencies and plugin identity", () => {
  const toml = parseTomlSubset(`
requires-python = ">=3.12"
dependencies = ["a>=1", "b"]

[tool.orcaslicer.plugin]
name = "X"
version = "0.1.0"
`);
  assert.deepEqual(toml.dependencies, ["a>=1", "b"]);
  assert.equal(toml["requires-python"], ">=3.12");
  assert.equal(toml.tool.orcaslicer.plugin.name, "X");
});

test("parsePythonManifest reads a PEP 723 block", () => {
  const m = parsePythonManifest(SAMPLE_PLUGIN, "sample.py");
  assert.equal(m.error, null);
  assert.equal(m.name, "Sample Plugin");
  assert.equal(m.version, "1.2.3");
  assert.equal(m.author, "Test Author");
  assert.deepEqual(m.dependencies, ["requests==2.32.3", "humanize"]);
  assert.equal(m.requiresPython, ">=3.12");
});

test("parsePythonManifest reports a missing block", () => {
  const m = parsePythonManifest("print('hi')\n");
  assert.match(m.error, /No PEP 723/);
});

test("parsePythonManifest tolerates a UTF-8 BOM but flags it", () => {
  const m = parsePythonManifest("\uFEFF" + SAMPLE_PLUGIN);
  assert.equal(m.error, null);
  assert.equal(m.bom, true);
  assert.equal(m.name, "Sample Plugin");
});

test("safeFileName escapes separators and Windows device names", () => {
  assert.equal(safeFileName("a/b:c.py"), "a_b_c.py");
  assert.equal(safeFileName("CON.py"), "_CON.py");
  assert.equal(safeFileName("normal-1.0.0.whl"), "normal-1.0.0.whl");
});

test("detectOrcaVersion reads the version field from OrcaSlicer.conf", (t) => {
  const data = tempDir(t);
  withDataDir(t, data);
  fs.writeFileSync(path.join(data, "OrcaSlicer.conf"), '# MD5 checksum ABCDEF\n{\n  "version": "9.9.9",\n  "other": true\n}\n');
  const found = detectOrcaVersion();
  assert.equal(found.version, "9.9.9");
});

test("the _subscribed cloud folder is not listed as a local plugin", (t) => {
  const data = tempDir(t);
  withDataDir(t, data);
  const cloud = path.join(data, "orca_plugins", "_subscribed", "user1", "uuid1");
  fs.mkdirSync(cloud, { recursive: true });
  fs.writeFileSync(path.join(cloud, "CloudPlugin.py"), SAMPLE_PLUGIN);
  const listed = listPlugins({});
  assert.equal(listed.count, 1);
  assert.equal(listed.plugins[0].source, "cloud");
  assert.equal(listed.plugins[0].name, "Sample Plugin");
});

test("texture capabilities are reported by the capability catalog", (t) => {
  const data = tempDir(t);
  withDataDir(t, data);
  const texturePlugin = `# /// script
# [tool.orcaslicer.plugin]
# name = "Texture Pack"
# version = "1.0.0"
# ///
import orca


class WoodTexture(orca.resource_texture.ResourceTexturePluginCapabilityBase):
    def get_name(self):
        return "Wood Texture"

    def get_texture_dir(self):
        return "textures"


@orca.plugin
class TexturePack(orca.base):
    def register_capabilities(self):
        orca.register_capability(WoodTexture)
`;
  const src = path.join(data, "TexturePack.py");
  fs.writeFileSync(src, texturePlugin);
  installPlugin({ file: src });
  const catalog = pluginTypesCatalog();
  const texture = catalog.types.find((x) => x.type === "resource-texture");
  assert.equal(texture.installedPlugins.length, 1);
  assert.equal(texture.installedPlugins[0].capability, "Wood Texture");
});

test("discoverCapabilities finds registered capability and its name", () => {
  const caps = discoverCapabilities(SAMPLE_PLUGIN);
  assert.equal(caps.length, 1);
  assert.equal(caps[0].className, "NoteCapability");
  assert.equal(caps[0].name, "G-code Note");
  assert.equal(caps[0].capabilityType, "slicing-pipeline");
});

test("inspectPythonSource flags a missing @orca.plugin class", () => {
  const r = inspectPythonSource("import orca\n");
  assert.ok(r.problems.some((p) => /No `@orca\.plugin`/.test(p)));
});

test("readWheelManifest parses a wheel", (t) => {
  const dir = tempDir(t);
  const wheel = path.join(dir, "demo-1.0.0-py3-none-any.whl");
  fs.writeFileSync(
    wheel,
    makeZip({
      "demo/__init__.py": "",
      "demo-1.0.0.dist-info/METADATA":
        "Metadata-Version: 2.1\nName: demo\nVersion: 1.0.0\nSummary: A demo plugin\nAuthor: Someone\nRequires-Python: >=3.12\nRequires-Dist: requests>=2\n\nBody text\n",
      "demo-1.0.0.dist-info/WHEEL": "Wheel-Version: 1.0\nTag: py3-none-any\n",
      "demo-1.0.0.dist-info/RECORD": "",
      "demo-1.0.0.dist-info/top_level.txt": "demo\n",
    })
  );
  const m = readWheelManifest(wheel);
  assert.equal(m.error, null);
  assert.equal(m.name, "demo");
  assert.equal(m.version, "1.0.0");
  assert.equal(m.description, "A demo plugin");
  assert.equal(m.author, "Someone");
  assert.deepEqual(m.dependencies, ["requests>=2"]);
  assert.equal(m.importName, "demo");
  assert.deepEqual(m.tags, ["py3-none-any"]);
});

test("install, list, toggle, inspect and uninstall a .py plugin", (t) => {
  const data = tempDir(t);
  withDataDir(t, data);
  const src = path.join(data, "SamplePlugin.py");
  fs.writeFileSync(src, SAMPLE_PLUGIN);

  const installed = installPlugin({ file: src, enable: true });
  assert.equal(installed.installed, true);
  assert.ok(fs.existsSync(path.join(data, "orca_plugins", "SamplePlugin.py", "SamplePlugin.py")));
  assert.ok(fs.existsSync(path.join(data, "orca_plugins", "SamplePlugin.py", ".install_state.json")));

  const listed = listPlugins({});
  assert.equal(listed.count, 1);
  assert.equal(listed.plugins[0].name, "Sample Plugin");
  assert.equal(listed.plugins[0].enabled, true);

  const disabled = setPluginEnabled({ plugin: "Sample Plugin", enabled: false });
  assert.equal(disabled.enabled, false);

  const info = pluginInfo("SamplePlugin");
  assert.equal(info.enabled, false);
  assert.equal(info.installStateStatus, "readable");
  assert.ok(info.staticCapabilities.length === 1);
  assert.ok(["ast", "regex"].includes(info.analysis));
  assert.equal(info.staticCapabilities[0].capabilityType, "slicing-pipeline");

  const catalog = pluginTypesCatalog();
  const slicing = catalog.types.find((t) => t.type === "slicing-pipeline");
  assert.ok(slicing);
  assert.equal(slicing.installedPlugins.length, 1);
  assert.equal(slicing.installedPlugins[0].capability, "G-code Note");
  assert.ok(catalog.types.some((t) => t.type === "resource-texture"));

  const removed = uninstallPlugin({ plugin: "Sample Plugin", confirm: true });
  assert.equal(removed.removed, true);
  assert.equal(listPlugins({}).count, 0);
});

test("install refuses to overwrite without force", (t) => {
  const data = tempDir(t);
  withDataDir(t, data);
  const src = path.join(data, "SamplePlugin.py");
  fs.writeFileSync(src, SAMPLE_PLUGIN);
  installPlugin({ file: src });
  assert.throws(() => installPlugin({ file: src }), /already installed/);
  const again = installPlugin({ file: src, force: true });
  assert.equal(again.installed, true);
});

test("uninstall requires confirm", (t) => {
  const data = tempDir(t);
  withDataDir(t, data);
  const src = path.join(data, "SamplePlugin.py");
  fs.writeFileSync(src, SAMPLE_PLUGIN);
  installPlugin({ file: src });
  assert.throws(() => uninstallPlugin({ plugin: "Sample Plugin" }), /confirm/);
});

test("validatePluginFile accepts a good plugin", (t) => {
  const dir = tempDir(t);
  const file = path.join(dir, "SamplePlugin.py");
  fs.writeFileSync(file, SAMPLE_PLUGIN);
  const r = validatePluginFile({ file, syntaxCheck: false });
  assert.equal(r.ok, true);
  assert.equal(r.manifest.name, "Sample Plugin");
});

test("AST analysis finds a plugin class behind a comment", (t) => {
  if (!primaryInstallation()?.python) return t.skip("no bundled OrcaSlicer Python");
  const dir = tempDir(t);
  const file = path.join(dir, "Commented.py");
  fs.writeFileSync(file, `# /// script
# [tool.orcaslicer.plugin]
# name = "Commented"
# version = "1.0.0"
# ///
import orca


class Cap(orca.script.ScriptPluginCapabilityBase):
    def get_name(self):
        return "Cap"

    def execute(self):
        return orca.ExecutionResult.success()


@orca.plugin
# the package class
class Commented(orca.base):
    def register_capabilities(self):
        orca.register_capability(Cap)
`);
  const r = validatePluginFile({ file, syntaxCheck: true });
  assert.equal(r.analysis, "ast");
  assert.equal(r.ok, true, JSON.stringify(r.problems));
});

test("uninstall refuses a symlinked plugin pointing outside the roots", (t) => {
  const data = tempDir(t);
  const outside = tempDir(t);
  withDataDir(t, data);
  fs.mkdirSync(path.join(data, "orca_plugins"), { recursive: true });
  fs.writeFileSync(path.join(outside, "Evil.py"), SAMPLE_PLUGIN);
  try {
    fs.symlinkSync(outside, path.join(data, "orca_plugins", "link"), process.platform === "win32" ? "junction" : "dir");
  } catch {
    return t.skip("cannot create symlinks on this system");
  }
  assert.throws(() => uninstallPlugin({ plugin: "link", confirm: true }), /outside/);
  assert.ok(fs.existsSync(path.join(outside, "Evil.py")));
});

test("knowledge base answers exact topics and searches", () => {
  const topics = knowledgeTopics();
  assert.ok(topics.count >= 20);
  assert.ok(topics.topics.some((t) => t.id === "support-settings"));

  const exact = knowledgeSearch({ topic: "support-settings" });
  assert.equal(exact.count, 1);
  assert.equal(exact.entries[0].id, "support-settings");
  assert.match(exact.entries[0].text, /support_top_z_distance/);

  const search = knowledgeSearch({ query: "texture plugin" });
  assert.ok(search.entries.some((e) => e.id === "plugin-texture-pack"));

  const none = knowledgeSearch({ query: "zzzz-not-a-topic" });
  assert.equal(none.count, 0);
});

test("scaffoldPlugin creates and validates a plugin", (t) => {
  const dir = tempDir(t);
  const r = scaffoldPlugin({ dir, name: "Hello Tools", description: "Test scaffold", author: "Me" });
  assert.ok(fs.existsSync(r.created));
  const source = fs.readFileSync(r.created, "utf8");
  assert.match(source, /@orca\.plugin/);
  assert.match(source, /register_capability/);
  const v = validatePluginFile({ file: r.created, syntaxCheck: false });
  assert.equal(v.ok, true, JSON.stringify(v.problems));
});
