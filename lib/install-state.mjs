// Read/write of OrcaSlicer's per-plugin sidecar `.install_state.json`.
// Schema mirrors PluginInstallState in src/slic3r/plugin/PluginFsUtils.hpp.

import fs from "node:fs";
import path from "node:path";
import { INSTALL_STATE_FILE } from "./paths.mjs";

export function emptyPermissions() {
  return {
    fs_read: [],
    fs_readwrite: [],
    fs_create: [],
    fs_delete: [],
    network_http: [],
    network_socket: [],
    process: [],
    threading: false,
    events: [],
    full_access: false,
    tools: false,
  };
}

export function defaultState({
  installedFrom = "local",
  installedVersion = "",
  pluginName = "",
  cloudUuid = "",
  enabled = true,
  capabilities = [],
  permissions = emptyPermissions(),
} = {}) {
  return {
    installed_from: installedFrom,
    installed_version: installedVersion,
    plugin_name: pluginName,
    ...(cloudUuid ? { cloud_uuid: cloudUuid } : {}),
    permissions,
    enabled,
    capabilities,
  };
}

/**
 * Read a sidecar.
 * Returns { status: "readable" | "absent" | "unreadable", state, error }.
 */
export function readInstallState(pluginDir) {
  const file = path.join(pluginDir, INSTALL_STATE_FILE);
  if (!fs.existsSync(file)) {
    return { status: "absent", state: null, error: null, file };
  }
  try {
    const raw = fs.readFileSync(file, "utf8");
    const state = JSON.parse(raw);
    if (!state || typeof state !== "object" || Array.isArray(state)) {
      throw new Error("sidecar is not a JSON object");
    }
    const permissions = { ...emptyPermissions(), ...(state.permissions || {}) };
    for (const key of Object.keys(emptyPermissions())) {
      if (Array.isArray(emptyPermissions()[key])) {
        if (!Array.isArray(permissions[key])) permissions[key] = [];
      } else if (typeof permissions[key] !== "boolean") {
        permissions[key] = Boolean(permissions[key]);
      }
    }
    const capabilities = Array.isArray(state.capabilities)
      ? state.capabilities
          .filter((item) => item && typeof item === "object")
          .flatMap((item) => Object.entries(item).map(([name, enabled]) => [String(name), Boolean(enabled)]))
      : [];
    return {
      status: "readable",
      file,
      error: null,
      state: {
        installed_from: String(state.installed_from || ""),
        installed_version: String(state.installed_version || ""),
        plugin_name: String(state.plugin_name || ""),
        ...(state.cloud_uuid ? { cloud_uuid: String(state.cloud_uuid) } : {}),
        permissions,
        enabled: state.enabled !== false,
        capabilities,
      },
    };
  } catch (err) {
    return { status: "unreadable", state: null, error: err.message, file };
  }
}

/** Serialize a state in exactly the shape OrcaSlicer writes. */
export function serializeState(state) {
  const out = {
    installed_from: state.installed_from || "local",
    installed_version: state.installed_version || "",
    plugin_name: state.plugin_name || "",
  };
  if (state.cloud_uuid) out.cloud_uuid = state.cloud_uuid;
  out.enabled = state.enabled !== false;
  out.permissions = { ...emptyPermissions(), ...(state.permissions || {}) };
  out.capabilities = (state.capabilities || []).map(([name, enabled]) => ({ [name]: Boolean(enabled) }));
  return JSON.stringify(out, null, 2) + "\n";
}

/** Atomically write the sidecar (tmp file + rename). */
export function writeInstallState(pluginDir, state) {
  const target = path.join(pluginDir, INSTALL_STATE_FILE);
  const tmp = `${target}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, serializeState(state), "utf8");
  fs.renameSync(tmp, target);
  return target;
}
