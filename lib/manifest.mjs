// Plugin manifest parsing.
// A .py plugin carries identity in a PEP 723 block:
//   # /// script
//   # requires-python = ">=3.12"
//   # dependencies = ["requests==2.32.3"]
//   #
//   # [tool.orcaslicer.plugin]
//   # name = "My Plugin"
//   # description = "..."
//   # author = "Me"
//   # version = "1.0.0"
//   # ///
// A .whl plugin carries identity in its METADATA file (see wheel.mjs).

import fs from "node:fs";
import path from "node:path";
import { readWheelManifest } from "./wheel.mjs";

/**
 * Extract the PEP 723 TOML payload from a Python plugin source.
 * Returns null when no `# /// script` block is present.
 */
export function extractPep723Block(source) {
  const lines = String(source).split(/\r?\n/);
  const toml = [];
  let inside = false;
  for (const line of lines) {
    const trimmed = line.replace(/\s+$/, "");
    if (!inside) {
      if (trimmed === "# /// script") inside = true;
      continue;
    }
    if (trimmed === "# ///") return toml.join("\n");
    if (trimmed === "#") {
      toml.push("");
    } else if (/^#[ \t]/.test(line)) {
      toml.push(line.slice(2));
    } else {
      // A non-comment line ends an unterminated block.
      return toml.join("\n");
    }
  }
  return inside ? toml.join("\n") : null;
}

function stripComment(line) {
  let out = "";
  let quote = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      out += ch;
      if (ch === quote && line[i - 1] !== "\\") quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
    } else if (ch === "#") {
      break;
    } else {
      out += ch;
    }
  }
  return out;
}

function parseScalar(text) {
  const v = text.trim();
  if (v === "true") return true;
  if (v === "false") return false;
  if (/^[+-]?\d+$/.test(v)) return Number(v);
  if (/^[+-]?\d+\.\d+$/.test(v)) return Number(v);
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, "\n").replace(/\\\\/g, "\\");
  }
  return v;
}

function splitArrayItems(body) {
  const items = [];
  let current = "";
  let quote = null;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quote) {
      current += ch;
      if (ch === quote && body[i - 1] !== "\\") quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === ",") {
      if (current.trim()) items.push(parseScalar(current));
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) items.push(parseScalar(current));
  return items;
}

/**
 * Small TOML subset parser: tables, dotted table headers, strings, numbers,
 * booleans and (possibly multi-line) arrays. Enough for PEP 723 blocks.
 */
export function parseTomlSubset(text) {
  const root = {};
  let section = [];
  let pendingKey = null;
  let pendingSection = null;
  let pending = "";

  const assign = (target, keys, value) => {
    let node = target;
    for (const key of keys.slice(0, -1)) {
      if (typeof node[key] !== "object" || node[key] === null) node[key] = {};
      node = node[key];
    }
    node[keys[keys.length - 1]] = value;
  };

  for (const rawLine of String(text).split(/\r?\n/)) {
    const line = stripComment(rawLine).trim();
    if (!line) continue;

    if (pendingKey !== null) {
      pending += " " + line;
      if (balanced(pending)) {
        assign(root, [...pendingSection, pendingKey], parseValue(pending));
        pendingKey = null;
        pending = "";
      }
      continue;
    }

    if (line.startsWith("[") && line.endsWith("]")) {
      section = line.slice(1, -1).split(".").map((s) => s.trim()).filter(Boolean);
      continue;
    }

    const eq = line.indexOf("=");
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim();
    const valueText = line.slice(eq + 1).trim();
    if (!balanced(valueText)) {
      pendingKey = key;
      pendingSection = section;
      pending = valueText;
      continue;
    }
    assign(root, [...section, key], parseValue(valueText));
  }
  return root;
}

function balanced(text) {
  let depth = 0;
  let quote = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === quote && text[i - 1] !== "\\") quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === "[") {
      depth++;
    } else if (ch === "]") {
      depth--;
    }
  }
  return depth <= 0 && quote === null;
}

function parseValue(text) {
  const v = text.trim();
  if (v.startsWith("[") && v.endsWith("]")) return splitArrayItems(v.slice(1, -1));
  return parseScalar(v);
}

/** Parse a .py plugin source into a normalized manifest. */
export function parsePythonManifest(source, file = "") {
  const raw = String(source);
  const bom = raw.charCodeAt(0) === 0xfeff;
  const block = extractPep723Block(bom ? raw.slice(1) : raw);
  const manifest = {
    format: "py",
    file,
    bom,
    name: "",
    id: "",
    version: "",
    description: "",
    author: "",
    dependencies: [],
    requiresPython: "",
    error: null,
  };
  if (block === null) {
    manifest.error = "No PEP 723 metadata block (`# /// script` ... `# ///`) found";
    return manifest;
  }
  let toml;
  try {
    toml = parseTomlSubset(block);
  } catch (err) {
    manifest.error = `Malformed PEP 723 metadata: ${err.message}`;
    return manifest;
  }
  const plugin = toml?.tool?.orcaslicer?.plugin || {};
  manifest.name = typeof plugin.name === "string" ? plugin.name : "";
  manifest.id = typeof plugin.id === "string" ? plugin.id : "";
  manifest.version = typeof plugin.version === "string" ? plugin.version : "";
  manifest.description = typeof plugin.description === "string" ? plugin.description : "";
  manifest.author = typeof plugin.author === "string" ? plugin.author : "";
  manifest.dependencies = Array.isArray(toml.dependencies) ? toml.dependencies.map(String) : [];
  manifest.requiresPython = typeof toml["requires-python"] === "string" ? toml["requires-python"] : "";
  return manifest;
}

/** Read and parse a plugin package (.py or .whl). */
export function readManifest(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".py") {
    return parsePythonManifest(fs.readFileSync(file, "utf8"), file);
  }
  if (ext === ".whl") {
    return readWheelManifest(file);
  }
  throw new Error(`Plugin package must be a .py or .whl file, got: ${ext || "(no extension)"}`);
}

export const CAPABILITY_TYPES = [
  { type: "script", prefix: "script.ScriptPluginCapabilityBase", description: "Runs on demand from the Plugins dialog (Run)." },
  { type: "pages", prefix: "pages.PagesPluginCapabilityBase", description: "Adds a tab/page in the main window." },
  { type: "slicing-pipeline", prefix: "slicing.SlicingPipelineCapabilityBase", description: "Hooks slicing steps and G-code post-processing." },
  { type: "printer-connection", prefix: "printer_agent.PrinterAgentBase", description: "Provides a printer agent (network connection, job sending)." },
  { type: "resource-texture", prefix: "resource_texture.ResourceTexturePluginCapabilityBase", description: "Provides texture resources (for example build-plate textures)." },
  { type: "resource-printer-asset", prefix: "resource_printer_asset.ResourcePrinterAssetPluginCapabilityBase", description: "Provides printer assets (bed models and similar files)." },
];

/** Map a Python base class (e.g. `orca.script.ScriptPluginCapabilityBase`) to a capability type. */
export function capabilityTypeForBase(base) {
  if (!base) return null;
  const known = CAPABILITY_TYPES.find(
    (c) => base === `orca.${c.prefix}` || base.endsWith("." + c.prefix.split(".").pop())
  );
  return known ? known.type : null;
}

/** Best-effort static discovery of capabilities registered by a .py plugin. */
export function discoverCapabilities(source) {
  const text = String(source);
  const classes = new Map();
  const classRe = /class\s+([A-Za-z_]\w*)\s*\(\s*orca\.((?:[A-Za-z_][\w.]*))\s*\)/g;
  let m;
  while ((m = classRe.exec(text))) {
    const base = m[2];
    classes.set(m[1], { className: m[1], base: base, capabilityType: capabilityTypeForBase(`orca.${base}`) });
  }
  for (const [className, info] of classes) {
    const classIdx = text.search(new RegExp(`class\\s+${className}\\s*\\(`));
    const nextClass = text.slice(classIdx + 1).search(/\nclass\s+/);
    const body = text.slice(classIdx, nextClass < 0 ? undefined : classIdx + 1 + nextClass);
    const nameMatch = body.match(/def\s+get_name\s*\(\s*self\s*\)[\s\S]*?return\s+(["'])(.*?)\1/);
    info.name = nameMatch ? nameMatch[2] : "";
  }
  const registered = [];
  const regRe = /register_capability\s*\(\s*([A-Za-z_]\w*)\s*\)/g;
  while ((m = regRe.exec(text))) {
    const info = classes.get(m[1]);
    registered.push(info ? { ...info, registered: true } : { className: m[1], registered: true, capabilityType: null, name: "" });
  }
  return registered;
}

/** Basic structural checks for a .py plugin source. */
export function inspectPythonSource(source) {
  const text = String(source);
  const problems = [];
  const warnings = [];
  const pluginClasses = [...text.matchAll(/@orca\.plugin\s*\n\s*class\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/g)];
  if (pluginClasses.length === 0) problems.push("No `@orca.plugin` package class found");
  if (pluginClasses.length > 1) problems.push(`Exactly one @orca.plugin class is allowed, found ${pluginClasses.length}`);
  for (const pc of pluginClasses) {
    if (!/orca\.base/.test(pc[2])) problems.push(`@orca.plugin class ${pc[1]} must subclass orca.base (got ${pc[2].trim()})`);
  }
  if (!/register_capability\s*\(/.test(text)) problems.push("No `orca.register_capability(...)` call found");
  const caps = discoverCapabilities(text);
  if (caps.length === 0) warnings.push("No capability classes detected statically; check the plugin at runtime");
  for (const c of caps) if (!c.name) warnings.push(`Capability ${c.className} has no statically readable get_name() return`);
  if (!/\bimport\s+orca\b/.test(text)) problems.push("The source does not import the `orca` module");
  return { problems, warnings, capabilities: caps };
}
