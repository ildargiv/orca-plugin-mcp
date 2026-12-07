// Discovery of installed plugin packages under OrcaSlicer's plugin roots.

import fs from "node:fs";
import path from "node:path";
import { pluginsDir, subscribedDir, SUBSCRIBED_DIR_NAME } from "./paths.mjs";
import { readManifest } from "./manifest.mjs";
import { readInstallState } from "./install-state.mjs";

const ENTRY_EXTS = new Set([".py", ".whl"]);

function ignoredDir(name) {
  return name.startsWith(".") || name.startsWith("__");
}

function entryFiles(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isFile() && ENTRY_EXTS.has(path.extname(d.name).toLowerCase()))
    .map((d) => path.join(dir, d.name));
}

function describePackage(pkgDir, { source, cloudUser = "" }) {
  const rel = path.relative(pluginsDir(), pkgDir).split(path.sep).join("/");
  const descriptor = {
    id: rel,
    source,
    cloudUser,
    path: pkgDir,
    entry: null,
    name: "",
    version: "",
    installedVersion: "",
    author: "",
    description: "",
    enabled: false,
    capabilities: [],
    permissions: null,
    valid: false,
    error: null,
    warnings: [],
  };

  let entries;
  try {
    entries = entryFiles(pkgDir);
  } catch (err) {
    descriptor.error = `Cannot read plugin directory: ${err.message}`;
    return descriptor;
  }
  if (entries.length === 0) {
    descriptor.error = "No .py or .whl entry file in the plugin folder";
    return descriptor;
  }
  if (entries.length > 1) {
    descriptor.error = `Ambiguous plugin folder: ${entries.length} entry files (${entries.map((e) => path.basename(e)).join(", ")})`;
    return descriptor;
  }
  descriptor.entry = entries[0];
  try {
    const manifest = readManifest(descriptor.entry);
    descriptor.name = manifest.name || path.basename(descriptor.entry, path.extname(descriptor.entry));
    descriptor.version = manifest.version || "";
    descriptor.author = manifest.author || "";
    descriptor.description = manifest.description || "";
    descriptor.format = manifest.format;
    descriptor.dependencies = manifest.dependencies || [];
    descriptor.importName = manifest.importName || "";
    if (manifest.error) {
      descriptor.error = manifest.error;
    } else {
      descriptor.valid = true;
    }
  } catch (err) {
    descriptor.error = err.message;
  }

  const sidecar = readInstallState(pkgDir);
  if (sidecar.status === "readable") {
    descriptor.enabled = sidecar.state.enabled;
    descriptor.installedVersion = sidecar.state.installed_version || "";
    descriptor.capabilities = sidecar.state.capabilities.map(([name, enabled]) => ({ name, enabled }));
    descriptor.permissions = sidecar.state.permissions;
  } else {
    if (sidecar.status === "unreadable") descriptor.warnings.push(`Unreadable .install_state.json: ${sidecar.error}`);
    descriptor.enabled = false;
  }
  return descriptor;
}

function subdirectories(root) {
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((d) => !ignoredDir(d.name))
    .map((d) => path.join(root, d.name))
    .filter((p) => {
      try {
        return fs.statSync(p).isDirectory(); // follows symlinks/junctions
      } catch {
        return false;
      }
    });
}

/** Scan every plugin root. */
export function scanPlugins() {
  const plugins = [];
  for (const dir of subdirectories(pluginsDir())) {
    if (path.basename(dir) === SUBSCRIBED_DIR_NAME) continue; // cloud plugins are scanned below
    plugins.push(describePackage(dir, { source: "local" }));
  }
  for (const userDir of subdirectories(subscribedDir())) {
    for (const dir of subdirectories(userDir)) {
      plugins.push(describePackage(dir, { source: "cloud", cloudUser: path.basename(userDir) }));
    }
  }
  return plugins.sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id));
}

function matches(plugin, needle) {
  const n = needle.toLowerCase();
  const fields = [plugin.id, plugin.name, plugin.entry ? path.basename(plugin.entry) : "", plugin.path];
  return fields.some((f) => f && f.toLowerCase().includes(n));
}

/**
 * Resolve a user reference (id, folder, entry stem, display name or full path)
 * to exactly one installed plugin. Throws with candidates when ambiguous.
 */
export function resolvePlugin(ref, plugins = scanPlugins()) {
  if (!ref || typeof ref !== "string") throw new Error("Plugin reference is required");
  const candidatePath = path.resolve(ref);
  const exact = plugins.filter((p) => path.resolve(p.path) === candidatePath);
  if (exact.length === 1) return exact[0];

  const exactId = plugins.filter((p) => p.id.toLowerCase() === ref.toLowerCase());
  if (exactId.length === 1) return exactId[0];

  const found = plugins.filter((p) => matches(p, ref));
  if (found.length === 1) return found[0];
  if (found.length === 0) {
    const available = plugins.map((p) => p.id).join(", ") || "(none)";
    throw new Error(`Plugin not found: ${ref}. Installed plugins: ${available}`);
  }
  throw new Error(`Plugin reference is ambiguous: ${ref}. Matches: ${found.map((p) => `${p.name || "?"} (${p.id})`).join(", ")}`);
}
