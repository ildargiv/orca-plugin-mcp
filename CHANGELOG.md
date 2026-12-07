# Changelog

## 0.1.0

First release.

- MCP server (stdio JSON-RPC, zero dependencies) for OrcaSlicer 2.5+ plugins.
- `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`.
- `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall`.
- `orca_plugins_validate` with optional Python syntax check via OrcaSlicer's
  bundled interpreter.
- `orca_plugins_scaffold` for `script`, `pages` and `post-processing` plugins.
- `orca_plugins_search` against the Orca Cloud plugin hub (bearer token).
- `orca_memory`: lock-safe, atomic, opt-out local JSON memory with facts,
  defaults, an event log, search, export and import.
- Tests: unit coverage plus an end-to-end MCP stdio session exercising every
  tool, and a GitHub Actions matrix (3 OS x Node 18/20/22/24).
