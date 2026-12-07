// MCP tool definitions and handlers.

import {
  installPlugin,
  listPlugins,
  pathsInfo,
  pluginInfo,
  pluginTypesCatalog,
  scaffoldPlugin,
  setPluginEnabled,
  uninstallPlugin,
  validatePluginFile,
} from "./operations.mjs";
import { searchCloudPlugins } from "./cloud.mjs";
import { knowledgeSearch, knowledgeTopics } from "./knowledge.mjs";
import {
  memoryExport,
  memoryForget,
  memoryGet,
  memoryImport,
  memoryLearn,
  memoryLogEvent,
  memorySearch,
  memorySet,
  memoryStatus,
} from "./memory.mjs";

export const TOOLS = [
  {
    name: "orca_paths",
    description:
      "Show the OrcaSlicer environment this server sees: data directory, plugin roots, whether they exist, detected OrcaSlicer installations (executable, resources, bundled Python), active environment overrides and platform. Call this first when something cannot be found.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "orca_plugin_types",
    description:
      "Catalog of OrcaSlicer plugin capability types (script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset) with descriptions, base classes, documentation links and which installed plugins provide each type. Call this to learn what plugins can currently do - including newer capabilities such as textures - instead of relying on model memory.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "orca_knowledge",
    description:
      "Built-in expert knowledge base about OrcaSlicer and 3D printing: plugin API and capability types, texture packs, preset hierarchy, headless CLI slicing, 3MF structure, support settings, surface finishes, multicolor/IFS, G-code markers, material temperatures, drying, calibration order, troubleshooting, printer families and a recommended agent workflow. Supports exact topic lookup and full-text search. Use it before guessing.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", description: "Exact topic id, e.g. support-settings (call with list:true to see all ids)." },
        query: { type: "string", description: "Free-text search across titles, tags and content." },
        limit: { type: "number", description: "Maximum entries to return. Default 5, max 20." },
        list: { type: "boolean", description: "List every available topic instead of searching." },
      },
    },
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
      "Search the Orca Cloud plugin hub (the same catalog the OrcaSlicer Plugins dialog browses). Requires an Orca Cloud bearer token in ORCA_API_TOKEN (or the token argument); without one it returns the hub URL and instructions. Supports paging and the hub's filters: tags, printer OS, capability types and sort order. Use orca_plugins_list for locally installed plugins.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search text." },
        limit: { type: "number", description: "Page size, 1-100. Default 20." },
        offset: { type: "number", description: "Paging offset. Default 0." },
        sort: { type: "string", description: "Sort order used by the hub, e.g. updated-desc. Default updated-desc." },
        tags: { type: "array", items: { type: "string" }, description: "Filter by tags." },
        types: { type: "array", items: { type: "string" }, description: "Filter by capability types (e.g. script, slicing-pipeline, printer-connection)." },
        os: { type: "array", items: { type: "string" }, description: "Filter by supported OS (windows, macos, linux)." },
        token: { type: "string", description: "Optional Orca Cloud bearer token; defaults to ORCA_API_TOKEN." },
      },
    },
  },
  {
    name: "orca_memory",
    description:
      "Local, opt-out memory shared across agent sessions: learned defaults, facts with notes and tags, and an event log of installs/enables/uninstalls. Stored as plain JSON at ~/.orca-plugin-mcp/memory.json (override ORCA_PLUGIN_MCP_HOME, disable with ORCA_PLUGIN_MCP_NO_MEMORY=1). Actions: status (default), get, set, learn, search, forget, export, import. Nothing is sent anywhere.",
    inputSchema: {
      type: "object",
      properties: {
        action: {
          type: "string",
          enum: ["status", "get", "set", "learn", "search", "forget", "export", "import"],
          description: "Operation to perform. Default status.",
        },
        section: { type: "string", description: "get/forget: defaults, facts, events, stats or all." },
        key: { type: "string", description: "Fact key for get/learn/forget." },
        path: { type: "string", description: "set: dotted path, e.g. defaults.dataDir or facts.petg.supportGap." },
        value: {
          description: "set/learn: any JSON value.",
          oneOf: [{ type: "string" }, { type: "number" }, { type: "boolean" }, { type: "object" }, { type: "array" }],
        },
        notes: {
          description: "learn: note or notes to merge into the fact.",
          oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }],
        },
        tags: { type: "array", items: { type: "string" }, description: "learn: tags to merge." },
        source: { type: "string", description: "learn: where the fact came from (user, docs, test...)." },
        query: { type: "string", description: "search: text to match in facts and events." },
        limit: { type: "number", description: "search: maximum results. Default 20." },
        file: { type: "string", description: "export/import: JSON file path." },
        merge: { type: "boolean", description: "import: merge into existing memory (default true) or replace it (requires confirm)." },
        confirm: { type: "boolean", description: "forget section=all and import merge=false require confirm: true." },
      },
    },
  },
];

async function memoryTool(args = {}) {
  switch (args.action || "status") {
    case "status":
      return memoryStatus();
    case "get":
      return memoryGet(args);
    case "set":
      return memorySet(args);
    case "learn":
      return memoryLearn(args);
    case "search":
      return memorySearch(args);
    case "forget":
      return memoryForget(args);
    case "export":
      return memoryExport(args);
    case "import":
      return memoryImport(args);
    default:
      throw new Error(`Unknown memory action: ${args.action}`);
  }
}

export const HANDLERS = {
  orca_paths: async () => ({ ...pathsInfo(), memory: memoryStatus() }),
  orca_knowledge: async (args) =>
    args?.list || (!args?.topic && !args?.query) ? knowledgeTopics() : knowledgeSearch(args || {}),
  orca_plugin_types: async () => pluginTypesCatalog(),
  orca_plugins_list: async (args) => listPlugins(args),
  orca_plugins_info: async (args) => pluginInfo(args.plugin),
  orca_plugins_install: async (args) => {
    const result = await installPlugin(args);
    await memoryLogEvent({
      tool: "orca_plugins_install",
      summary: `Installed ${result.manifest?.name || result.path}`,
      data: { path: result.path, enabled: result.enabled },
    });
    return result;
  },
  orca_plugins_enable: async (args) => {
    const result = await setPluginEnabled(args);
    await memoryLogEvent({
      tool: "orca_plugins_enable",
      summary: `${result.enabled ? "Enabled" : "Disabled"} ${result.plugin}${args.capability ? ` (${args.capability})` : ""}`,
    });
    return result;
  },
  orca_plugins_uninstall: async (args) => {
    const result = await uninstallPlugin(args);
    await memoryLogEvent({
      tool: "orca_plugins_uninstall",
      summary: `Uninstalled ${result.id}`,
      data: { path: result.path },
    });
    return result;
  },
  orca_plugins_validate: async (args) => validatePluginFile(args),
  orca_plugins_scaffold: async (args) => {
    const result = await scaffoldPlugin(args);
    await memoryLogEvent({ tool: "orca_plugins_scaffold", summary: `Scaffolded ${result.created}` });
    return result;
  },
  orca_plugins_search: async (args) => searchCloudPlugins(args),
  orca_memory: async (args) => memoryTool(args),
};
