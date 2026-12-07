// Path resolution for OrcaSlicer's data directory, plugin roots and installation.
// Mirrors the locations OrcaSlicer itself uses:
//   {data_dir}/orca_plugins/                      locally installed plugins
//   {data_dir}/orca_plugins/_subscribed/<uid>/    cloud-subscribed plugins

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const PLUGIN_DIR_NAME = "orca_plugins";
export const SUBSCRIBED_DIR_NAME = "_subscribed";
export const INSTALL_STATE_FILE = ".install_state.json";

export function isWindows() {
  return process.platform === "win32";
}

export function isMac() {
  return process.platform === "darwin";
}

/**
 * OrcaSlicer data directory (wxStandardPaths::GetUserDataDir()).
 * Override with ORCA_DATA_DIR when Orca uses a non-default location.
 */
export function dataDir() {
  if (process.env.ORCA_DATA_DIR) return path.resolve(process.env.ORCA_DATA_DIR);
  if (isWindows()) {
    const appData = process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
    return path.join(appData, "OrcaSlicer");
  }
  if (isMac()) {
    return path.join(os.homedir(), "Library", "Application Support", "OrcaSlicer");
  }
  const configHome = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config");
  return path.join(configHome, "OrcaSlicer");
}

/** Root of all installed plugins. Override with ORCA_PLUGINS_DIR. */
export function pluginsDir() {
  if (process.env.ORCA_PLUGINS_DIR) return path.resolve(process.env.ORCA_PLUGINS_DIR);
  return path.join(dataDir(), PLUGIN_DIR_NAME);
}

/** Root of cloud-subscribed plugins: one subdirectory per Orca Cloud user id. */
export function subscribedDir() {
  return path.join(pluginsDir(), SUBSCRIBED_DIR_NAME);
}

/** All roots that may contain plugin packages. */
export function pluginRoots() {
  return [pluginsDir(), subscribedDir()];
}

/** Candidate OrcaSlicer installation directories, most likely first. */
export function installCandidates() {
  if (isWindows()) {
    const local = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    return [
      "C:\\Program Files\\OrcaSlicer",
      path.join(local, "Programs", "OrcaSlicer"),
    ];
  }
  if (isMac()) return ["/Applications/OrcaSlicer.app"];
  return ["/usr/bin", "/usr/local/bin", "/opt/OrcaSlicer", path.join(os.homedir(), ".local", "bin")];
}

export function exeName() {
  return isWindows() ? "orca-slicer.exe" : "orca-slicer";
}

/** Installed OrcaSlicer locations that actually exist on this machine. */
export function foundInstallations() {
  const found = [];
  for (const dir of installCandidates()) {
    const exe = path.join(dir, exeName());
    if (fs.existsSync(exe)) {
      found.push({
        dir,
        executable: exe,
        resources: path.join(dir, "resources"),
        python: bundledPython(dir),
      });
    }
  }
  return found;
}

function bundledPython(installDir) {
  const candidates = isWindows()
    ? [path.join(installDir, "python", "python.exe")]
    : [path.join(installDir, "python", "bin", "python3"), path.join(installDir, "python", "python3")];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

/** First found installation, or null. */
export function primaryInstallation() {
  return foundInstallations()[0] || null;
}

/**
 * OrcaSlicer version, read from the application config once OrcaSlicer has
 * run at least once (the config starts with a checksum line, so match the
 * version field instead of parsing the whole file as JSON).
 */
export function detectOrcaVersion() {
  const file = path.join(dataDir(), "OrcaSlicer.conf");
  if (!fs.existsSync(file)) return null;
  try {
    const match = fs.readFileSync(file, "utf8").match(/"version"\s*:\s*"([^"]+)"/);
    return match ? { version: match[1], source: file } : null;
  } catch {
    return null;
  }
}

/** Filesystem-safe name used by Orca for the install folder of a plugin file. */
export function safeFileName(name) {
  let out = String(name)
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/[. ]+$/g, "")
    .slice(0, 180) || "plugin";
  // Windows reserves device names even with an extension (CON.py is not a normal file).
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(out)) out = `_${out}`;
  return out;
}

/** True when child is strictly inside parent (after resolution where possible). */
export function isInside(child, parent) {
  const c = path.resolve(child);
  const p = path.resolve(parent);
  const rel = path.relative(p, c);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}
