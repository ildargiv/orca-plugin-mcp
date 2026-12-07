// High-level operations on OrcaSlicer plugin packages.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  dataDir,
  detectOrcaVersion,
  ensureDir,
  foundInstallations,
  isInside,
  pluginsDir,
  primaryInstallation,
  safeFileName,
  subscribedDir,
} from "./paths.mjs";
import { capabilityTypeForBase, CAPABILITY_TYPES, discoverCapabilities, inspectPythonSource, readManifest } from "./manifest.mjs";
import { analyzePythonAst } from "./pyast.mjs";
import { defaultState, readInstallState, writeInstallState } from "./install-state.mjs";
import { resolvePlugin, scanPlugins } from "./catalog.mjs";

export function pathsInfo() {
  return {
    dataDir: dataDir(),
    pluginsDir: pluginsDir(),
    subscribedDir: subscribedDir(),
    pluginsDirExists: fs.existsSync(pluginsDir()),
    overrides: {
      ORCA_DATA_DIR: process.env.ORCA_DATA_DIR || null,
      ORCA_PLUGINS_DIR: process.env.ORCA_PLUGINS_DIR || null,
      ORCA_API_TOKEN: process.env.ORCA_API_TOKEN ? "(set)" : null,
      ORCA_API_URL: process.env.ORCA_API_URL || null,
    },
    installations: foundInstallations(),
    orcaVersion: detectOrcaVersion(),
    platform: process.platform,
  };
}

export function pluginTypesCatalog() {
  const docs = {
    pluginSystem: "https://github.com/OrcaSlicer/OrcaSlicer/wiki/plugin_system",
    development: "https://www.orcaslicer.com/wiki/developer_reference/plugin_development/plugin_development.html",
    apiReference: "https://www.orcaslicer.com/wiki/developer_reference/plugin_development/api_reference/registry.html",
    hub: "https://cloud.orcaslicer.com/app/plugins/plugin-hub",
  };
  const types = CAPABILITY_TYPES.map((t) => ({
    type: t.type,
    baseClass: `orca.${t.prefix}`,
    description: t.description,
    installedPlugins: [],
  }));
  const unknown = [];
  for (const plugin of scanPlugins()) {
    if (!plugin.valid) continue;
    if (!plugin.entry || path.extname(plugin.entry).toLowerCase() !== ".py") {
      unknown.push({ plugin: plugin.id, reason: "Wheel plugin: capabilities are only known after OrcaSlicer loads it" });
      continue;
    }
    try {
      const caps = discoverCapabilities(fs.readFileSync(plugin.entry, "utf8"));
      for (const cap of caps) {
        const type = types.find((t) => t.type === cap.capabilityType);
        if (type) {
          type.installedPlugins.push({ plugin: plugin.id, pluginName: plugin.name, capability: cap.name || cap.className });
        } else if (cap.capabilityType === null) {
          unknown.push({ plugin: plugin.id, capability: cap.className, reason: "Capability base class not in the known catalog" });
        }
      }
    } catch {
      // ignore unreadable plugin sources; they are reported by orca_plugins_info
    }
  }
  return {
    orcaVersion: detectOrcaVersion(),
    docs,
    note:
      "Capability types are those of the OrcaSlicer 2.5 plugin API. A newer OrcaSlicer may add types " +
      "(check `orca_paths` for the installed version and the docs links), and installed plugins are detected " +
      "statically from their source.",
    types,
    unknown,
  };
}

export function listPlugins({ filter = "", includeInvalid = true } = {}) {
  let plugins = scanPlugins();
  if (filter) {
    const n = filter.toLowerCase();
    plugins = plugins.filter((p) =>
      [p.id, p.name, p.entry || "", p.author].some((f) => f && f.toLowerCase().includes(n))
    );
  }
  if (!includeInvalid) plugins = plugins.filter((p) => p.valid);
  return { count: plugins.length, plugins };
}

function capabilitiesFromAst(ast) {
  return (ast.registered || []).map((name) => {
    const cls = (ast.classes || []).find((c) => c.className === name);
    return cls
      ? {
          className: cls.className,
          base: cls.capabilityBase,
          capabilityType: capabilityTypeForBase(cls.capabilityBase),
          name: cls.getName || "",
          registered: true,
        }
      : { className: name, registered: true, capabilityType: null, name: "" };
  });
}

function checkAstStructure(ast) {
  const problems = [];
  const warnings = [];
  const plugins = ast.pluginClasses || [];
  if (plugins.length === 0) problems.push("No `@orca.plugin` package class found");
  if (plugins.length > 1) {
    problems.push(`Exactly one @orca.plugin class is allowed, found ${plugins.length}: ${plugins.join(", ")}`);
  }
  for (const name of plugins) {
    const cls = (ast.classes || []).find((c) => c.className === name);
    const bases = cls?.bases || [];
    if (!bases.some((b) => b === "orca.base")) {
      problems.push(`@orca.plugin class ${name} must subclass orca.base (got ${bases.join(", ") || "no bases"})`);
    }
  }
  const registered = ast.registered || [];
  if (registered.length === 0) problems.push("No `orca.register_capability(...)` call found");
  const seenNames = new Map();
  for (const name of registered) {
    const cls = (ast.classes || []).find((c) => c.className === name);
    if (!cls) {
      warnings.push(`register_capability(${name}) refers to a class not defined in the file`);
      continue;
    }
    if (!cls.capabilityBase) problems.push(`Capability ${name} does not subclass an orca capability base`);
    if (!cls.getName) warnings.push(`Capability ${name} has no statically readable get_name() return`);
    else if (seenNames.has(cls.getName)) problems.push(`Duplicate capability name "${cls.getName}" in ${seenNames.get(cls.getName)} and ${name}`);
    else seenNames.set(cls.getName, name);
  }
  return { problems, warnings };
}

export function pluginInfo(ref) {
  const plugin = resolvePlugin(ref);
  const sidecar = readInstallState(plugin.path);
  const info = { ...plugin, installState: sidecar.state, installStateStatus: sidecar.status };
  if (plugin.entry && path.extname(plugin.entry).toLowerCase() === ".py") {
    const source = fs.readFileSync(plugin.entry, "utf8");
    const python = primaryInstallation()?.python;
    const ast = analyzePythonAst(plugin.entry, python);
    if (ast && !ast.error) {
      info.analysis = "ast";
      info.staticCapabilities = capabilitiesFromAst(ast);
      const check = checkAstStructure(ast);
      info.warnings = [...(info.warnings || []), ...check.warnings];
      info.problems = check.problems;
    } else {
      info.analysis = "regex";
      info.staticCapabilities = discoverCapabilities(source);
      const inspection = inspectPythonSource(source);
      info.warnings = [
        ...(info.warnings || []),
        ...(ast?.error ? [`AST analysis unavailable (${ast.error}); used regex`] : []),
        ...inspection.warnings,
      ];
      info.problems = inspection.problems;
    }
  }
  return info;
}

function swapDir(staging, target) {
  const parent = path.dirname(target);
  const backup = path.join(parent, `.backup-${path.basename(target)}-${process.pid}-${Date.now()}`);
  const hadTarget = fs.existsSync(target);
  if (hadTarget) fs.renameSync(target, backup);
  try {
    fs.renameSync(staging, target);
  } catch (err) {
    if (hadTarget && fs.existsSync(backup)) fs.renameSync(backup, target);
    throw new Error(`Cannot replace ${target}: ${err.message}. Close OrcaSlicer if the plugin files are in use.`);
  }
  if (hadTarget) fs.rmSync(backup, { recursive: true, force: true });
}

export function installPlugin({ file, enable = true, force = false }) {
  if (!file) throw new Error("`file` is required: path to a .py or .whl plugin package");
  const source = path.resolve(file);
  if (!fs.existsSync(source) || !fs.statSync(source).isFile()) throw new Error(`File not found: ${source}`);
  const ext = path.extname(source).toLowerCase();
  if (ext !== ".py" && ext !== ".whl") throw new Error(`Plugin package must be a .py or .whl file, got: ${ext || "(no extension)"}`);

  const manifest = readManifest(source);
  if (manifest.error) throw new Error(`Invalid plugin package: ${manifest.error}`);

  const security = "Plugins run arbitrary Python inside OrcaSlicer. Install only code you trust; inspect it with orca_plugins_validate first.";
  const staticWarnings = [];
  if (ext === ".py") {
    const inspection = inspectPythonSource(fs.readFileSync(source, "utf8"));
    staticWarnings.push(...inspection.problems, ...inspection.warnings);
  }

  const root = ensureDir(pluginsDir());
  const target = path.join(root, safeFileName(path.basename(source)));
  if (fs.existsSync(target) && !force) {
    throw new Error(`Plugin already installed at ${target}. Pass force: true to reinstall.`);
  }

  let previous = null;
  if (fs.existsSync(target)) {
    const sidecar = readInstallState(target);
    if (sidecar.status === "readable") previous = sidecar.state;
  }

  const staging = path.join(root, `.staging-${process.pid}-${Date.now()}`);
  fs.mkdirSync(staging, { recursive: true });
  const stagedFile = path.join(staging, path.basename(source));
  try {
    fs.copyFileSync(source, stagedFile);
    swapDir(staging, target);
  } catch (err) {
    fs.rmSync(staging, { recursive: true, force: true });
    throw err;
  }

  // Orca revokes remembered permissions when a plugin is installed again.
  let capabilities;
  if (previous) {
    capabilities = previous.capabilities;
  } else if (ext === ".py") {
    capabilities = discoverCapabilities(fs.readFileSync(path.join(target, path.basename(source)), "utf8"))
      .filter((c) => c.name)
      .map((c) => [c.name, true]);
  } else {
    capabilities = [];
  }
  const state = defaultState({
    installedFrom: "local",
    installedVersion: manifest.version || "",
    pluginName: manifest.name || "",
    enabled: previous ? previous.enabled : Boolean(enable),
    capabilities,
  });
  writeInstallState(target, state);

  const installed = scanPlugins().find((p) => path.resolve(p.path) === path.resolve(target));
  return {
    installed: true,
    path: target,
    entry: path.join(target, path.basename(source)),
    manifest,
    enabled: state.enabled,
    capabilities: state.capabilities.map(([name, enabled]) => ({ name, enabled })),
    ...(installed ? { plugin: installed } : {}),
    security,
    ...(staticWarnings.length ? { warnings: [...new Set(staticWarnings)] } : {}),
    note: "Restart OrcaSlicer or reopen the Plugins dialog to pick up the change.",
  };
}

export function setPluginEnabled({ plugin: ref, enabled = true, capability = null }) {
  const plugin = resolvePlugin(ref);
  const sidecar = readInstallState(plugin.path);
  if (sidecar.status === "unreadable") throw new Error(`Cannot read .install_state.json: ${sidecar.error}`);

  let state;
  if (sidecar.status === "absent") {
    let capabilities = [];
    if (plugin.entry && path.extname(plugin.entry).toLowerCase() === ".py") {
      capabilities = discoverCapabilities(fs.readFileSync(plugin.entry, "utf8"))
        .filter((c) => c.name)
        .map((c) => [c.name, true]);
    }
    state = defaultState({
      installedFrom: plugin.source === "cloud" ? "cloud" : "local",
      installedVersion: plugin.version || "",
      pluginName: plugin.name || "",
      enabled: true,
      capabilities,
    });
  } else {
    state = sidecar.state;
  }

  if (capability) {
    const index = state.capabilities.findIndex(([name]) => name.toLowerCase() === String(capability).toLowerCase());
    if (index >= 0) {
      state.capabilities[index] = [state.capabilities[index][0], Boolean(enabled)];
    } else {
      // Not in the sidecar yet: accept a capability that the source statically declares.
      let staticNames = [];
      if (plugin.entry && path.extname(plugin.entry).toLowerCase() === ".py") {
        try {
          staticNames = discoverCapabilities(fs.readFileSync(plugin.entry, "utf8")).map((c) => c.name).filter(Boolean);
        } catch {
          // unreadable source: fall through to the error below
        }
      }
      const match = staticNames.find((name) => name.toLowerCase() === String(capability).toLowerCase());
      if (match) {
        state.capabilities.push([match, Boolean(enabled)]);
      } else {
        const known = state.capabilities.map(([name]) => name).join(", ") || "(none)";
        throw new Error(`Capability not found in install state: ${capability}. Known capabilities: ${known}. Load the plugin once in OrcaSlicer, or pass the exact capability name.`);
      }
    }
  } else {
    state.enabled = Boolean(enabled);
  }
  writeInstallState(plugin.path, state);
  return {
    plugin: plugin.id,
    enabled: state.enabled,
    capabilities: state.capabilities.map(([name, en]) => ({ name, enabled: en })),
    note: "Restart OrcaSlicer or reopen the Plugins dialog to apply.",
  };
}

export function uninstallPlugin({ plugin: ref, confirm = false }) {
  if (confirm !== true) throw new Error("Refusing to delete a plugin without confirm: true");
  const plugin = resolvePlugin(ref);
  // Resolve symlinks/junctions before the containment check, so a link inside
  // the plugin folder cannot redirect the recursive delete outside the roots.
  const real = (p) => {
    try {
      return fs.realpathSync.native(p);
    } catch {
      return path.resolve(p);
    }
  };
  const allowed = [pluginsDir(), subscribedDir()].some((root) => isInside(real(plugin.path), real(root)));
  if (!allowed) throw new Error(`Refusing to delete ${plugin.path}: outside the OrcaSlicer plugin roots`);
  fs.rmSync(plugin.path, { recursive: true, force: false });
  return {
    removed: true,
    path: plugin.path,
    id: plugin.id,
    note: plugin.source === "cloud" ? "The Orca Cloud subscription is unchanged; this only removes the local copy." : undefined,
  };
}

export function validatePluginFile({ file, syntaxCheck = true }) {
  if (!file) throw new Error("`file` is required");
  const source = path.resolve(file);
  if (!fs.existsSync(source)) throw new Error(`File not found: ${source}`);
  const manifest = readManifest(source);
  const problems = [];
  const warnings = [];
  let inspection = null;

  if (manifest.error) problems.push(manifest.error);
  if (manifest.bom) warnings.push("File starts with a UTF-8 BOM; OrcaSlicer's PEP 723 parser may not find the metadata block. Save as UTF-8 without BOM.");
  if (!manifest.name) warnings.push("Metadata has no plugin name");
  if (!manifest.version) warnings.push("Metadata has no plugin version");

  if (manifest.format === "py") {
    const code = fs.readFileSync(source, "utf8");
    const python = syntaxCheck ? primaryInstallation()?.python : null;
    const ast = python ? analyzePythonAst(source, python) : null;
    if (ast && !ast.error) {
      // The AST pass also parses the file, so it covers the syntax check.
      const check = checkAstStructure(ast);
      inspection = { ...check, capabilities: capabilitiesFromAst(ast), analysis: "ast" };
      problems.push(...check.problems);
      warnings.push(...check.warnings);
    } else {
      inspection = { ...inspectPythonSource(code), analysis: "regex" };
      if (ast?.error) warnings.push(`AST analysis failed (${ast.error}); used regex`);
      problems.push(...inspection.problems);
      warnings.push(...inspection.warnings);
      if (syntaxCheck) {
        if (!python) {
          warnings.push("Python syntax check skipped: no bundled OrcaSlicer Python found");
        } else {
          const res = spawnSync(
            python,
            ["-c", "import ast,sys; ast.parse(open(sys.argv[1], encoding='utf-8').read())", source],
            { timeout: 20000, windowsHide: true }
          );
          if (res.status !== 0) {
            problems.push(`Python syntax error: ${(res.stderr || res.stdout || "").toString().trim().slice(0, 800)}`);
          }
        }
      }
    }
  } else {
    for (const tag of manifest.tags || []) {
      if (!tag.endsWith("-none-any")) warnings.push(`Platform-specific wheel tag ${tag}: only compatible on matching systems`);
    }
  }

  return {
    ok: problems.length === 0,
    file: source,
    manifest,
    problems,
    warnings,
    ...(inspection ? { capabilities: inspection.capabilities, analysis: inspection.analysis } : {}),
  };
}

function pascalCase(text) {
  const parts = String(text).split(/[^A-Za-z0-9]+/).filter(Boolean);
  return parts.map((p) => p[0].toUpperCase() + p.slice(1)).join("") || "MyPlugin";
}

function slug(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "my-plugin";
}

function metadataBlock({ name, description, author, version, dependencies = [] }) {
  const lines = [
    "# /// script",
    `# requires-python = ">=3.12"`,
    `# dependencies = [${dependencies.map((d) => JSON.stringify(d)).join(", ")}]`,
    "#",
    "# [tool.orcaslicer.plugin]",
  ];
  if (name) lines.push(`# name = ${JSON.stringify(name)}`);
  if (description) lines.push(`# description = ${JSON.stringify(description)}`);
  if (author) lines.push(`# author = ${JSON.stringify(author)}`);
  if (version) lines.push(`# version = ${JSON.stringify(version)}`);
  lines.push("# ///");
  return lines.join("\n");
}

export function scaffoldPlugin({
  dir,
  name = "My Plugin",
  description = "A new OrcaSlicer plugin.",
  author = "",
  version = "0.1.0",
  type = "script",
  capabilityName = "",
  force = false,
}) {
  if (!dir) throw new Error("`dir` is required: folder where the plugin file should be created");
  const targetDir = path.resolve(dir);
  ensureDir(targetDir);
  const capName = capabilityName || name;
  const base = pascalCase(name);
  const capClass = `${base}Capability`;
  const pkgClass = `${base}Plugin`;
  let body;

  if (type === "script") {
    body = `import orca


class ${capClass}(orca.script.ScriptPluginCapabilityBase):
    def get_name(self):
        return ${JSON.stringify(capName)}

    def execute(self):
        return orca.ExecutionResult.success(${JSON.stringify(`${capName}: done`)})


@orca.plugin
class ${pkgClass}(orca.base):
    def register_capabilities(self):
        orca.register_capability(${capClass})
`;
  } else if (type === "pages") {
    body = `import orca


class ${capClass}(orca.pages.PagesPluginCapabilityBase):
    def get_name(self):
        return ${JSON.stringify(capName)}

    def get_ui(self):
        return """<h2>${capName}</h2><p>Edit this page in ${slug(name)}.py</p>"""


@orca.plugin
class ${pkgClass}(orca.base):
    def register_capabilities(self):
        orca.register_capability(${capClass})
`;
  } else if (type === "post-processing") {
    body = `import orca


class ${capClass}(orca.slicing.SlicingPipelineCapabilityBase):
    def get_name(self):
        return ${JSON.stringify(capName)}

    def execute(self, ctx):
        if ctx.step != orca.slicing.Step.psGCodePostProcess:
            return orca.ExecutionResult.success()
        try:
            with open(ctx.gcode_path, "a", encoding="utf-8") as f:
                f.write("\\n; processed by ${capName}\\n")
        except Exception as exc:
            return orca.ExecutionResult.failure(
                orca.PluginResult.RecoverableError,
                f"Could not post-process G-code: {exc}")
        return orca.ExecutionResult.success("G-code post-processed")


@orca.plugin
class ${pkgClass}(orca.base):
    def register_capabilities(self):
        orca.register_capability(${capClass})
`;
  } else {
    throw new Error(`Unsupported plugin type: ${type}. Use script, pages or post-processing.`);
  }

  const file = path.join(targetDir, `${slug(name)}.py`);
  if (fs.existsSync(file) && !force) throw new Error(`File already exists: ${file}. Pass force: true to overwrite.`);
  fs.writeFileSync(
    file,
    metadataBlock({ name, description, author, version }) + "\n" + body,
    "utf8"
  );

  const validation = validatePluginFile({ file, syntaxCheck: true });
  return {
    created: file,
    type,
    validation,
    next: `Install with: orca_plugins_install { file: ${JSON.stringify(file)} }`,
  };
}
