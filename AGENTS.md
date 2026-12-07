# AGENTS.md — orca-plugin-mcp

Instructions and accumulated knowledge for agents working on this repository.

## Project

MCP server (stdio JSON-RPC, zero npm dependencies, Node.js 18+) for managing
OrcaSlicer 2.5+ plugins. Entry point: `server.mjs`. Tools live in `lib/tools.mjs`,
operations in `lib/operations.mjs`.

## Commands

```bash
node --check server.mjs
npm test        # node --test test/mcp.test.mjs test/memory.test.mjs test/server.test.mjs
```

Always run `npm test` before committing. The end-to-end test spawns the real
server over stdio, so it covers protocol wiring, not just handlers.

## Rules

- Zero dependencies: only the Node standard library. Do not add npm packages.
- Never touch a real user plugin directory in tests. Set `ORCA_DATA_DIR` to a
  temp directory (see `test/mcp.test.mjs`).
- Deleting plugins requires an explicit `confirm: true`; keep that guard.
- Keep tool descriptions accurate and in English; the README has a short
  Russian section.
- Update tests when the tool list changes (`test/server.test.mjs` asserts the
  exact tool names).

## OrcaSlicer plugin facts (verified against OrcaSlicer 2.5.x)

### Locations

| Path | Meaning |
| --- | --- |
| `{data_dir}/orca_plugins/<package>/` | Local plugins |
| `{data_dir}/orca_plugins/_subscribed/<user_id>/<uuid>/` | Cloud-subscribed plugins |
| `{data_dir}/orca_plugins/<package>/.install_state.json` | Enabled state, capabilities, permissions |
| `{data_dir}/orca_plugins/config.json` | Per-capability configuration |
| `{data_dir}/log/python_*.log` | Plugin tracebacks and print output |

`data_dir()`: Windows `%APPDATA%\OrcaSlicer`, macOS
`~/Library/Application Support/OrcaSlicer`, Linux
`${XDG_CONFIG_HOME:-~/.config}/OrcaSlicer`.

Verified live on Windows with OrcaSlicer 2.5.3: the data directory is created at
`%APPDATA%\OrcaSlicer`, and a plugin installed by this MCP (PEP 723 `.py` plus
`.install_state.json`) is discovered, auto-loaded on startup and registers its
capability (`Discovered plugin ... Found 1 plugin manifests ... SUCCESS`).

### Package formats

- `.py`: PEP 723 block `# /// script` … `# ///` with root keys
  `requires-python`, `dependencies` and a `[tool.orcaslicer.plugin]` table
  (`name`, `description`, `author`, `version`). `parse_pep723_toml` ignores
  unknown keys; there is no `type` field.
- `.whl`: standard wheel, exactly one `.dist-info` with `METADATA`, `WHEEL`,
  `RECORD`. Identity from METADATA (`Name`, `Version`, `Summary`, `Author`,
  `Requires-Dist`). Entry package: `Import-Name` → single `top_level.txt` →
  normalized Name.

### Install layout

`<plugins_dir>/<filesystem-safe source filename>/<source filename>`.
A reinstall revokes remembered permissions. A missing `.install_state.json`
means `enabled = false` (Orca never auto-loads a package it did not install).

### Capability types (OrcaSlicer 2.5)

`script`, `pages`, `slicing-pipeline`, `printer-connection`,
`resource-texture`, `resource-printer-asset`, plus further enum values that
plugins may register (`Analysis`, `Importer`, `Exporter`, `Visualization`).
Capabilities are reached by C++ type cast at workflow call sites; a plugin's
"type" is just the set of capabilities it registers.

### Orca Cloud API

Base `https://api.orcaslicer.com`, auth `https://auth.orcaslicer.com`, web hub
`https://cloud.orcaslicer.com/app/plugins/plugin-hub`. All plugin catalog
endpoints need a bearer token (without one: `401 missing_authorization`).

| Endpoint | Purpose |
| --- | --- |
| `GET /api/v1/plugins/explore?limit&offset&sort&search&tags&os&types` | Catalog browse; returns `{ data, next_offset, total_count }` |
| `GET /api/v1/plugins/explore/filter-options?facet&query&limit&offset` | Filter facets |
| `GET /api/v1/plugins/{id}` | Plugin details + changelog |
| `GET /api/v1/plugins/mine` | Owned plugins |
| `GET /api/v1/plugins/subscriptions`, `GET /subscriptions/list` | Subscriptions |
| `POST /api/v1/plugins/subscriptions` `{plugin_id}` | Subscribe |
| `DELETE /api/v1/plugins/subscriptions?ids=` | Unsubscribe |
| `GET /api/v1/plugins/download` | Download package |

The hub models moderation and security: `risk_level` (low/medium/high),
permission categories (files, orcaslicer, network, code, system), findings and
quarantine state.

### App facts

- OrcaSlicer 2.5+ ships an embedded CPython (`python/python.exe` on Windows),
  `uv.exe` under `resources/tools/uv`, and plugins in `.opc` vendor bundles.
- The plugin hub and local install are documented at
  `https://orcaslicer.com/wiki/plugins/` and the developer reference at
  `https://www.orcaslicer.com/wiki/developer_reference/plugin_development/`.
- Flash Studio is FlashForge's OrcaSlicer fork (`Orca-Flashforge.dll`); it has
  no plugin hub. OrcaSlicer itself supports FlashForge printers (AD5X included).

## Distribution

- GitHub: `https://github.com/ildargiv/orca-plugin-mcp` (public, topics set).
- Website (GitHub Pages from `/docs`): `https://ildargiv.github.io/orca-plugin-mcp/`.
- SEO/AI discovery assets: `docs/robots.txt` (AI crawlers allowed),
  `docs/sitemap.xml`, `docs/llms.txt`, JSON-LD (SoftwareApplication + FAQPage),
  Open Graph/Twitter meta in `docs/index.html`.
- README translations: `README.<lang>.md` for ru, zh, es, hi, ar, fr, bn, pt,
  ur, id, de, ja, ko, fa, tr, vi. English is authoritative.
- npm publishing is still pending: the machine has no npm auth (`npm login`).

## Roadmap

- Done: `orca_memory` (`lib/memory.mjs`) - lock-safe, atomic, opt-out JSON store.
- Done: detect the installed OrcaSlicer version from `OrcaSlicer.conf`.
- Done: AST-based plugin analysis via the bundled Python (`lib/pyast.mjs`).
- Cloud search needs a real token to verify the response shape end to end.
- Done: verified against a live OrcaSlicer install (discovery, auto-load, uninstall).
