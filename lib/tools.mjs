// MCP tool definitions and handlers.

import {
  installPlugin,
  listPlugins,
  pathsInfo,
  pluginInfo,
  scaffoldPlugin,
  setPluginEnabled,
  uninstallPlugin,
  validatePluginFile,
} from "./operations.mjs";
import { searchCloudPlugins } from "./cloud.mjs";

export const TOOLS = [
  {
    name: "orca_paths",
    description:
      "Show the OrcaSlicer environment this server sees: data directory, plugin roots, whether they exist, detected OrcaSlicer installations (executable, resources, bundled Python), active environment overrides and platform. Call this first when something cannot be found.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "orca_plugins_list",
    description:
      "List installed OrcaSlicer plugins (local and cloud-subscribed) with name, version, author, enabled state, per-capability enabled flags and validity. Optional substring filter over id, name, entry file and author. Invalid packages are included with their error unless includeInvalid is false.",
    inputSchema: {
      type: "object",
      properties: {
        filter: { type: "string", description: "Case-insensitive substring, e.g. \"makerworld\" or \"0.2.0\"." },
        includeInvalid: { type: "boolean", description: "Include packages whose manifest cannot be read. Default true." },
      },
    },
  },
  {
    name: "orca_plugins_info",
    description:
      "Full details for one installed plugin: manifest fields, dependencies, install-state (enabled, capabilities, permissions), static capability discovery, warnings and problems. The plugin can be referenced by id, folder name, entry file stem, display name or path.",
    inputSchema: {
      type: "object",
      properties: {
        plugin: { type: "string", description: "Plugin id, folder, display name, entry stem or path." },
      },
      required: ["plugin"],
    },
  },
  {
    name: "orca_plugins_install",
    description:
      "Install a local plugin package (.py or .whl) into OrcaSlicer's orca_plugins folder, write its .install_state.json and optionally enable it. Reinstalling over an existing plugin requires force=true (remembered permissions are reset, like OrcaSlicer does). Restart OrcaSlicer afterwards.",
    inputSchema: {
      type: "object",
      properties: {
        file: { type: "string", description: "Path to the .py or .whl plugin package." },
        enable: { type: "boolean", description: "Enable the plugin after install. Default true." },
        force: { type: "boolean", description: "Reinstall over an existing plugin. Default false." },
      },
      required: ["file"],
    },
  },
  {
    name: "orca_plugins_enable",
    description:
      "Enable or disable an installed plugin as a whole, or one of its capabilities. Writes the per-plugin .install_state.json. Use capability to toggle a single capability by name (it must already be listed in the install state).",
    inputSchema: {
      type: "object",
      properties: {
        plugin: { type: "string", description: "Plugin id, folder, display name, entry stem or path." },
        enabled: { type: "boolean", description: "true to enable, false to disable. Default true." },
        capability: { type: "string", description: "Optional capability name to toggle instead of the whole plugin." },
      },
      required: ["plugin"],
    },
  },
  {
    name: "orca_plugins_uninstall",
    description:
      "Delete an installed plugin package from disk. Requires confirm=true. For cloud plugins this only removes the local copy; the Orca Cloud subscription is unchanged.",
    inputSchema: {
      type: "object",
      properties: {
        plugin: { type: "string", description: "Plugin id, folder, display name, entry stem or path." },
        confirm: { type: "boolean", description: "Must be true; guards against accidental deletion." },
      },
      required: ["plugin", "confirm"],
    },
  },
  {
    name: "orca_plugins_validate",
    description:
      "Inspect a plugin file without installing it: parse PEP 723 or wheel metadata, check the @orca.plugin package class, orca.base base class, register_capability calls and capability classes, and optionally compile the Python source with OrcaSlicer's bundled interpreter. Returns ok, problems and warnings.",
    inputSchema: {
      type: "object",
      properties: {
        file: { type: "string", description: "Path to the .py or .whl plugin package." },
        syntaxCheck: { type: "boolean", description: "Compile .py sources with the bundled Python. Default true." },
      },
      required: ["file"],
    },
  },
  {
    name: "orca_plugins_scaffold",
    description:
      "Create a new OrcaSlicer plugin skeleton (.py with PEP 723 metadata, one capability class and an @orca.plugin package class) in a folder. Types: script (runs from the Plugins dialog), pages (adds a main-window tab), post-processing (slicing-pipeline G-code post-processor). The generated file is validated immediately.",
    inputSchema: {
      type: "object",
      properties: {
        dir: { type: "string", description: "Folder where the plugin file is created." },
        name: { type: "string", description: "Display name, e.g. \"Benchmark Tools\"." },
        description: { type: "string", description: "Short description for the metadata block." },
        author: { type: "string", description: "Author name." },
        version: { type: "string", description: "Initial version. Default 0.1.0." },
        type: { type: "string", enum: ["script", "pages", "post-processing"], description: "Capability type. Default script." },
        capabilityName: { type: "string", description: "Capability display name. Defaults to the plugin name." },
        force: { type: "boolean", description: "Overwrite an existing file. Default false." },
      },
      required: ["dir"],
    },
  },
  {
    name: "orca_plugins_search",
    description:
      "Search the Orca Cloud plugin hub. Requires an Orca Cloud bearer token in ORCA_API_TOKEN (or token argument); without one, returns the hub URL and instructions. Use orca_plugins_list for locally installed plugins.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search text." },
        limit: { type: "number", description: "Maximum results. Default 20." },
        token: { type: "string", description: "Optional Orca Cloud bearer token; defaults to ORCA_API_TOKEN." },
      },
    },
  },
];

export const HANDLERS = {
  orca_paths: async () => pathsInfo(),
  orca_plugins_list: async (args) => listPlugins(args),
  orca_plugins_info: async (args) => pluginInfo(args.plugin),
  orca_plugins_install: async (args) => installPlugin(args),
  orca_plugins_enable: async (args) => setPluginEnabled(args),
  orca_plugins_uninstall: async (args) => uninstallPlugin(args),
  orca_plugins_validate: async (args) => validatePluginFile(args),
  orca_plugins_scaffold: async (args) => scaffoldPlugin(args),
  orca_plugins_search: async (args) => searchCloudPlugins(args),
};
