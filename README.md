# orca-plugin-mcp

**MCP server for OrcaSlicer 2.5+ plugins** — lets any MCP-capable agent list, inspect, install, enable/disable, validate, scaffold and uninstall OrcaSlicer plugins, and search the Orca Cloud plugin hub.

Zero dependencies, Node.js 18+, stdio JSON-RPC.

> OrcaSlicer 2.5.0 introduced a Python plugin system with an Orca Cloud plugin hub. This server gives an agent the same control over it that the Plugins dialog gives a human.

## Requirements

- Node.js 18 or newer.
- OrcaSlicer 2.5+ (for the plugin folders and for Python syntax checks).
- Any MCP-capable client: OpenCode, Claude Desktop, Claude Code, Cursor, Cline, Windsurf, ChatGPT/Codex via an MCP bridge, etc.

The server works without OrcaSlicer running. It only touches files.

## Install

```bash
# from npm (once published)
npx orca-plugin-mcp

# or from a checkout
git clone <repo> orca-plugin-mcp
cd orca-plugin-mcp
node server.mjs
```

## Connect an MCP client

### OpenCode (`opencode.json`)

```json
{
  "mcp": {
    "orca-plugin": {
      "type": "local",
      "command": ["node", "C:\\path\\to\\orca-plugin-mcp\\server.mjs"],
      "enabled": true
    }
  }
}
```

### Claude Desktop / Cursor (`claude_desktop_config.json`, `~/.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "orca-plugin": {
      "command": "node",
      "args": ["C:\\path\\to\\orca-plugin-mcp\\server.mjs"]
    }
  }
}
```

Restart the client and ask: *"Which OrcaSlicer plugins do I have installed?"*

## Tools

| Tool | Purpose |
| --- | --- |
| `orca_paths` | Show the OrcaSlicer data directory, plugin roots, detected installations, memory status and active overrides. |
| `orca_plugin_types` | Catalog of plugin capability types (script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset) with docs links and installed providers. |
| `orca_plugins_list` | List installed plugins (local and cloud-subscribed) with version, author, enabled state and per-capability flags. |
| `orca_plugins_info` | Full manifest, install state, permissions and static capability discovery for one plugin. |
| `orca_plugins_install` | Install a `.py` or `.whl` package into `orca_plugins/`, write `.install_state.json`, optionally enable it. |
| `orca_plugins_enable` | Enable/disable a whole plugin or a single capability. |
| `orca_plugins_uninstall` | Delete an installed plugin (requires `confirm: true`). |
| `orca_plugins_validate` | Inspect a file without installing: metadata, registration structure (AST via bundled Python, regex fallback), optional syntax check. |
| `orca_plugins_scaffold` | Generate a new plugin skeleton (`script`, `pages` or `post-processing`) and validate it. |
| `orca_plugins_search` | Search the Orca Cloud plugin hub (needs an Orca Cloud bearer token). |
| `orca_memory` | Local opt-out memory: status, get, set, learn, search, forget, export, import. |

## Screenshots

| | |
|---|---|
| ![orca_paths output](assets/mcp-paths.png) | ![capability catalog](assets/mcp-plugin-types.png) |
| `orca_paths` on a real machine | `orca_plugin_types` capability catalog |
| ![live plugin discovery](assets/orca-live-check.png) | ![tree supports](assets/supports-3d.png) |
| OrcaSlicer 2.5.3 discovering a plugin installed by this MCP | Tree supports from a real AD5X G-code, 30 layers |

![tree supports, single layer](assets/supports-layer.png)

*A single support layer (z = 18.25 mm) from `t-tree.gcode`: supports in cyan, model walls in orange.*

## Example prompts

- "List my OrcaSlicer plugins and tell me which ones are disabled."
- "Validate `C:\\Users\\me\\Downloads\\makerworld_importer.py` before I install it."
- "Install this wheel, enable it, and show me its capabilities."
- "Create a post-processing plugin that appends a timestamp to exported G-code."
- "Disable the `G-code Benchmark` capability of Sample Plugin."
- "Search Orca Cloud for a filament sync plugin."

## Where plugins live

The server mirrors OrcaSlicer's own layout under its data directory:

| Path | Meaning |
| --- | --- |
| `{data_dir}/orca_plugins/<package>/` | Locally installed plugins |
| `{data_dir}/orca_plugins/_subscribed/<user_id>/<uuid>/` | Cloud-subscribed plugins |
| `{data_dir}/orca_plugins/<package>/.install_state.json` | Per-plugin enabled state, capabilities and remembered permissions |

Default data directory:

- Windows: `%APPDATA%\OrcaSlicer`
- macOS: `~/Library/Application Support/OrcaSlicer`
- Linux: `${XDG_CONFIG_HOME:-~/.config}/OrcaSlicer`

## Environment variables

| Variable | Effect |
| --- | --- |
| `ORCA_DATA_DIR` | Override the OrcaSlicer data directory. |
| `ORCA_PLUGINS_DIR` | Override the plugin root directly. |
| `ORCA_API_TOKEN` | Orca Cloud bearer token for `orca_plugins_search`. |
| `ORCA_API_URL` | Override the Orca Cloud API base URL (default `https://api.orcaslicer.com`). |
| `ORCA_PLUGIN_MCP_HOME` | Where `orca_memory` stores its JSON (default `~/.orca-plugin-mcp`). |
| `ORCA_PLUGIN_MCP_NO_MEMORY` | Set to `1` to disable memory writes completely. |

## Memory

`orca_memory` keeps a small, human-readable profile at `~/.orca-plugin-mcp/memory.json`:

- **defaults** - your own named defaults (for example `defaults.dataDir`);
- **facts** - key/value notes with tags and a source, merged on repeated `learn` calls;
- **events** - automatic log of installs, enables/disables, uninstalls and scaffolds (capped at 200);
- **stats** - how many memory writes happened.

Writes are lock-protected and atomic, a corrupt file is backed up instead of being lost, and nothing leaves the machine. Use `export`/`import` to move the profile, `search` to recall, `forget` to prune, and `ORCA_PLUGIN_MCP_NO_MEMORY=1` to opt out.

## Plugin package formats

- **`.py`** — a single Python file with a PEP 723 metadata block:

  ```python
  # /// script
  # requires-python = ">=3.12"
  # dependencies = []
  #
  # [tool.orcaslicer.plugin]
  # name = "My Plugin"
  # description = "Does a useful thing."
  # author = "Me"
  # version = "1.0.0"
  # ///
  ```

- **`.whl`** — a standard Python wheel with one `.dist-info` containing `METADATA`, `WHEEL` and `RECORD`.

Both register capabilities through `@orca.plugin` / `orca.register_capability(...)` at load time.

## Security

- The server modifies files **only** under the OrcaSlicer plugin roots (plus the scaffold/validation paths you pass explicitly). Uninstall refuses paths outside those roots.
- Reinstalling a plugin resets its remembered permissions, matching OrcaSlicer's behavior.
- No telemetry. The only network request is the optional Orca Cloud catalog search, and only when a token is supplied.

## Development

```bash
node --check server.mjs
node --test test/mcp.test.mjs
```

## По-русски

**orca-plugin-mcp** — MCP-сервер для управления плагинами OrcaSlicer 2.5+: список установленных плагинов, подробная информация, установка `.py`/`.whl`, включение/выключение плагина и отдельных возможностей, удаление, проверка файла перед установкой, генерация заготовки нового плагина и поиск в каталоге Orca Cloud (по токену). Работает с любым MCP-клиентом (OpenCode, Claude, Cursor и т.д.), без зависимостей, на Node.js 18+.

## License

MIT © 2026 ildargiv
