# orca-plugin-mcp

**Agentisches 3D-Drucken für OrcaSlicer: Plugins über MCP verwalten.**

[English](README.md) · [Alle Sprachen](README.md#translations)

`orca-plugin-mcp` ist ein MCP-Server (Model Context Protocol), der einem KI-Agenten die Kontrolle über das Plugin-System von OrcaSlicer 2.5+ gibt: installierte Plugins auflisten, Manifeste und Fähigkeiten prüfen, `.py` und `.whl` installieren, ein Plugin oder eine einzelne Fähigkeit aktivieren/deaktivieren, sicher deinstallieren, Code mit OrcaSlicers mitgeliefertem Python validieren, Plugin-Gerüste erzeugen und den Orca-Cloud-Plugin-Hub durchsuchen.

## Funktionen

- Vollständiger Lebenszyklus lokaler Plugins: auflisten, prüfen, installieren, aktivieren, deaktivieren, deinstallieren.
- Kennt die Fähigkeitstypen: script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset.
- Echte Validierung: PEP 723, `@orca.plugin`, `register_capability` und AST-Analyse über OrcaSlicers Python (Regex als Rückfall).
- Wheel-Unterstützung (`.whl`) ohne Abhängigkeiten.
- Erzeugung von Plugin-Gerüsten (`script`, `pages`, `post-processing`).
- Suche in Orca Cloud mit Token, Filtern für Tags, Betriebssystem, Typen und Paging.
- Lokales Agenten-Gedächtnis, jederzeit abschaltbar.
- Null Abhängigkeiten, plattformübergreifend (Windows, macOS, Linux), mit Tests und CI.

## Voraussetzungen

- Node.js 18 oder neuer.
- OrcaSlicer 2.5 oder neuer.
- Ein MCP-fähiger Client: OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, ChatGPT/Codex über eine MCP-Brücke.

## Installation

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

Nach der npm-Veröffentlichung: `npx orca-plugin-mcp`.

## In OpenCode einbinden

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

## Werkzeuge

| Werkzeuge | Zweck |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | Umgebung, Fähigkeitskatalog und Plugin-Details |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | Installieren, aktivieren/deaktivieren, deinstallieren |
| `orca_plugins_validate`, `orca_plugins_scaffold` | Datei prüfen und neues Plugin erzeugen |
| `orca_plugins_search` | Orca-Cloud-Katalog durchsuchen |
| `orca_memory` | Lokales Agenten-Gedächtnis |

## Links

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- Website: https://ildargiv.github.io/orca-plugin-mcp/
- Orca-Plugin-Hub: https://cloud.orcaslicer.com/app/plugins/plugin-hub

MIT-Lizenz © 2026 ildargiv. Die vollständige Dokumentation steht in [README.md](README.md) (Englisch).
