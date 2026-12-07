# orca-plugin-mcp

**Agentic 3D printing for OrcaSlicer: manage, validate, install and scaffold plugins from any AI agent over MCP.**

[![MCP server](https://img.shields.io/badge/MCP-server-7b61ff.svg)](#)
[![OrcaSlicer 2.5+](https://img.shields.io/badge/OrcaSlicer-2.5%2B-ff8a3d.svg)](https://github.com/OrcaSlicer/OrcaSlicer)
[![Node.js 18+](https://img.shields.io/badge/node-%3E%3D18-339933.svg)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-success.svg)](#)

`orca-plugin-mcp` is a [Model Context Protocol](https://modelcontextprotocol.io) server that gives an AI agent control over the [OrcaSlicer](https://github.com/OrcaSlicer/OrcaSlicer) 2.5+ plugin system: it can list installed plugins, inspect manifests and capabilities, install `.py` and `.whl` packages, enable or disable a plugin or one capability, uninstall safely, validate plugin code with OrcaSlicer's own Python, scaffold new plugins, and search the Orca Cloud plugin hub.

If you are looking for an **MCP server for 3D printing**, an **OrcaSlicer MCP**, or a way to let **AI agents work with 3D printers**, this is the plugin-management layer of that workflow.

## Table of contents

- [Why this exists](#why-this-exists)
- [Features](#features)
- [Screenshots](#screenshots)
- [Requirements](#requirements)
- [Install](#install)
- [Connect your AI agent](#connect-your-ai-agent)
- [Tools](#tools)
- [Example prompts](#example-prompts)
- [How it works](#how-it-works)
- [Memory](#memory)
- [Orca Cloud plugin search](#orca-cloud-plugin-search)
- [Security](#security)
- [FAQ](#faq)
- [Development](#development)
- [Translations](#translations)
- [Search topics and keywords](#search-topics-and-keywords)
- [License](#license)

## Why this exists

OrcaSlicer 2.5 introduced a Python plugin system with a cloud hub. The Plugins dialog is fine for a human, but an AI agent cannot click through it. Agents need a deterministic, typed interface: read the plugin inventory, parse manifests, write the install sidecar, validate the code, and know where the plugin folders are on every operating system.

`orca-plugin-mcp` is that interface. It exposes the whole plugin lifecycle as MCP tools so Claude, ChatGPT/Codex, Cursor, OpenCode, Cline, Windsurf or any MCP-capable agent can do real work instead of guessing.

It is printer-agnostic: it works with any OrcaSlicer-supported printer. It was developed and verified live with a **FlashForge AD5X** on OrcaSlicer 2.5.3.

## Features

- **Full local plugin lifecycle** - list, inspect, install, enable/disable, uninstall.
- **Capability-aware** - understands script, pages, slicing-pipeline, printer-connection, resource-texture and resource-printer-asset capability types.
- **Real validation** - parses PEP 723 metadata, checks the `@orca.plugin` package class and `register_capability` structure, and uses AST analysis through OrcaSlicer's bundled Python when available (regex fallback otherwise).
- **Wheel support** - reads `.whl` metadata (`METADATA`, `WHEEL`, `RECORD`, import name) with a dependency-free ZIP parser.
- **Plugin scaffolding** - generates a valid plugin skeleton for script, pages or post-processing capabilities.
- **Cloud search** - browses the same Orca Cloud catalog endpoint as the OrcaSlicer plugin hub (bearer token required).
- **Local, opt-out memory** - remembers defaults, facts and an event log across agent sessions in plain JSON.
- **Cross-platform** - Windows, macOS and Linux data-directory resolution.
- **Zero dependencies** - only the Node.js standard library.
- **Tested** - unit tests plus an end-to-end MCP stdio session that exercises every tool, on a CI matrix of 3 operating systems and Node 18/20/22/24.

## Screenshots

| | |
|---|---|
| ![live plugin discovery](assets/orca-live-check.png) | ![OrcaSlicer Prepare view of a real deer model](assets/orca-prepare-deer.png) |
| OrcaSlicer 2.5.3 discovering a plugin installed by this MCP | A real `Deer_V2.3mf` prepared for the AD5X in OrcaSlicer |

![OrcaSlicer G-code preview](assets/orca-preview-deer.png)

*The same job in OrcaSlicer's G-code preview, with the generated support structure.*

![Textured domes in OrcaSlicer](assets/orca-textured-domes.png)

*Smooth domes turned into textured surfaces with a height-map pack installed by this MCP (`Surface Lab Textures`: waves, knurl, honeycomb), then sliced for the AD5X.*

![Fine texture on a real model](assets/orca-fine-texture.png)

*A fine honeycomb height-map applied to `Snow_Grenade.3mf` from the user's model folder and sliced: 418 layers, 35.7 MB of G-code.*

![Textured real models in OrcaSlicer](assets/orca-real-models-prepare.png)

*A Voronoi-textured Modern Tree and a honeycomb-textured Christmas Dog from the user's model folder, prepared for the AD5X.*

![Modern Tree G-code preview](assets/orca-tree-voronoi-preview.png)

*The Voronoi texture on the Modern Tree in the G-code preview - real toolpaths, not a render.*

![Christmas Dog G-code preview](assets/orca-dog-honeycomb-preview.png)

*The honeycomb texture on the Christmas Dog in the G-code preview, sliced with tree supports.*

![Relief showcase in OrcaSlicer](assets/orca-relief-showcase.png)

*One smooth reference dome next to four height-map reliefs (waves, knurl, honeycomb, voronoi) generated as a single STL and sliced for the AD5X.*

![Relief showcase G-code preview](assets/orca-relief-preview.png)

*The same relief plate in OrcaSlicer's G-code preview - the texture is real toolpath geometry, not a render.*

## Requirements

- Node.js 18 or newer.
- OrcaSlicer 2.5+ for the plugin folders, the bundled Python and the plugin hub.
- Any MCP-capable client: OpenCode, Claude Desktop, Claude Code, Cursor, Cline, Windsurf, ChatGPT/Codex via an MCP bridge, and others.

The server works while OrcaSlicer is closed: it only touches files.

## Install

```bash
# from npm (after the release)
npx orca-plugin-mcp

# or from GitHub
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node --test test/mcp.test.mjs test/memory.test.mjs test/server.test.mjs
node server.mjs
```

## Connect your AI agent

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
| `orca_plugins_validate` | Inspect a file without installing: metadata, registration structure, optional Python syntax check. |
| `orca_plugins_scaffold` | Generate a new plugin skeleton (`script`, `pages` or `post-processing`) and validate it. |
| `orca_plugins_search` | Search the Orca Cloud plugin hub (needs an Orca Cloud bearer token). |
| `orca_memory` | Local opt-out memory: status, get, set, learn, search, forget, export, import. |
| `orca_knowledge` | Built-in OrcaSlicer/3D-printing knowledge base: exact topics and full-text search. |

## Example prompts

- "List my OrcaSlicer plugins and tell me which ones are disabled."
- "Validate `C:\\Users\\me\\Downloads\\makerworld_importer.py` before I install it."
- "Install this wheel, enable it, and show me its capabilities."
- "Create a post-processing plugin that appends a timestamp to exported G-code."
- "Disable the `G-code Benchmark` capability of Sample Plugin."
- "Search Orca Cloud for a filament sync plugin."

## How it works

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

Plugin packages are either a single `.py` file with a PEP 723 metadata block or a standard Python wheel.

## Memory

`orca_memory` keeps a small, human-readable profile at `~/.orca-plugin-mcp/memory.json`:

- **defaults** - your own named defaults (for example `defaults.dataDir`);
- **facts** - key/value notes with tags and a source, merged on repeated `learn` calls;
- **events** - automatic log of installs, enables/disables, uninstalls and scaffolds (capped at 200);
- **stats** - how many memory writes happened.

Writes are lock-protected and atomic, a corrupt file is backed up instead of being lost, and nothing leaves the machine. Use `export`/`import` to move the profile, `search` to recall, `forget` to prune, and `ORCA_PLUGIN_MCP_NO_MEMORY=1` to opt out.

## Knowledge base

`orca_knowledge` ships a curated, source-based knowledge base about OrcaSlicer and 3D printing: the plugin API and capability types, texture packs, preset hierarchy, headless CLI slicing, 3MF structure, support settings, surface finishes, multicolor/IFS, G-code markers, material temperatures, drying, calibration order, troubleshooting, printer families and a recommended agent workflow. Look up an exact topic id or search full text; the base is read-only and available out of the box, so an agent does not start from zero.

## Orca Cloud plugin search
`orca_plugins_search` talks to the same catalog as the OrcaSlicer plugin hub (`https://cloud.orcaslicer.com/app/plugins/plugin-hub`). The catalog API requires an Orca Cloud bearer token:

```bash
export ORCA_API_TOKEN="<your Orca Cloud token>"
```

Without a token the tool returns the hub URL and instructions instead of failing. Supported filters mirror the hub: `search`, `tags`, `os`, `types`, `sort`, `limit` and `offset`.

## Security

- The server modifies files **only** under the OrcaSlicer plugin roots (plus the scaffold/validation paths you pass explicitly). Uninstall refuses paths outside those roots, including symlinked folders that resolve elsewhere.
- Reinstalling a plugin resets its remembered permissions, matching OrcaSlicer's behavior.
- Plugins are Python code that runs inside OrcaSlicer. Install only code you trust, and validate it first with `orca_plugins_validate`.
- No telemetry. The only network request is the optional Orca Cloud catalog search, and only when a token is supplied.

## FAQ

**What is orca-plugin-mcp?**
An MCP server that lets AI agents manage OrcaSlicer 2.5+ plugins: list, inspect, install, enable/disable, uninstall, validate, scaffold and search.

**Does it slice 3D models?**
No. It manages plugins. Slicing stays in OrcaSlicer (GUI or CLI).

**Which OrcaSlicer versions are supported?**
OrcaSlicer 2.5 and newer, because the plugin system was introduced in 2.5.

**Which AI agents can use it?**
Any MCP client: OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, ChatGPT/Codex through an MCP bridge, and custom agents.

**Does it work without a 3D printer?**
Yes. It only needs OrcaSlicer's folders and profiles; printing is done elsewhere.

**Which printers does it support?**
It is printer-agnostic. It was tested live with a FlashForge AD5X, and any OrcaSlicer-supported printer works the same.

**Where does it store data?**
Only in OrcaSlicer's own data directory and, for memory, `~/.orca-plugin-mcp/memory.json`. No cloud storage.

**Is it free?**
Yes, MIT licensed.

**Can I search cloud plugins without an account?**
No: the catalog API requires an Orca Cloud bearer token. You can still browse the hub in a browser.

## Development

```bash
node --check server.mjs
npm test
```

Project layout: `server.mjs` (MCP stdio loop), `lib/tools.mjs` (tool schemas and handlers), `lib/operations.mjs` (plugin operations), `lib/manifest.mjs` (PEP 723), `lib/wheel.mjs` (ZIP/wheel reader), `lib/pyast.mjs` (AST analysis), `lib/memory.mjs` (memory store).

## Translations

Project descriptions are available in: [Русский](README.ru.md), [中文](README.zh.md), [Español](README.es.md), [हिन्दी](README.hi.md), [العربية](README.ar.md), [Français](README.fr.md), [বাংলা](README.bn.md), [Português](README.pt.md), [اردو](README.ur.md), [Bahasa Indonesia](README.id.md), [Deutsch](README.de.md), [日本語](README.ja.md), [한국어](README.ko.md), [فارسی](README.fa.md), [Türkçe](README.tr.md), [Tiếng Việt](README.vi.md). The English README is the authoritative version.

## Search topics and keywords

MCP server for 3D printing, OrcaSlicer MCP, agentic 3D printing, AI agent for 3D printer, 3D printing automation, Model Context Protocol, MCP tools for OrcaSlicer, OrcaSlicer plugins, plugin manager, plugin hub, `.py` plugin, `.whl` plugin, G-code, STL, 3MF, FlashForge, AD5X, Creator 5, Guider 4, Klipper, Claude MCP, ChatGPT MCP, Cursor MCP, OpenCode MCP, Cline, Windsurf, LLM tools, Node.js MCP server.

## License

MIT © 2026 ildargiv
