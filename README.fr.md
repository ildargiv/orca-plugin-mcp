# orca-plugin-mcp

**Impression 3D agentique pour OrcaSlicer : gérez les plugins via MCP.**

[English](README.md) · [Toutes les langues](README.md#translations)

`orca-plugin-mcp` est un serveur MCP (Model Context Protocol) qui donne à un agent d'IA le contrôle du système de plugins d'OrcaSlicer 2.5+ : lister les plugins installés, inspecter les manifestes et les capacités, installer `.py` et `.whl`, activer ou désactiver un plugin ou une capacité, désinstaller proprement, valider le code avec le Python embarqué d'OrcaSlicer, générer des squelettes de plugins et rechercher dans le hub de plugins Orca Cloud.

## Fonctionnalités

- Cycle de vie complet du plugin local : lister, inspecter, installer, activer, désactiver, désinstaller.
- Connaissance des types de capacité : script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset.
- Validation réelle : PEP 723, `@orca.plugin`, `register_capability` et analyse AST avec le Python d'OrcaSlicer (repli regex).
- Prise en charge des wheels (`.whl`) sans dépendance.
- Génération de squelettes de plugins (`script`, `pages`, `post-processing`).
- Recherche Orca Cloud avec jeton, filtres par tags, OS, types et pagination.
- Mémoire locale de l'agent, désactivable.
- Zéro dépendance, multiplateforme (Windows, macOS, Linux), tests et CI.

## Prérequis

- Node.js 18 ou plus récent.
- OrcaSlicer 2.5 ou plus récent.
- Tout client MCP : OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, ChatGPT/Codex via un pont MCP.

## Installation

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

Après la publication npm : `npx orca-plugin-mcp`.

## Connexion à OpenCode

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

## Outils

| Outils | Rôle |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | Environnement, catalogue des capacités et détails des plugins |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | Installer, activer/désactiver, désinstaller |
| `orca_plugins_validate`, `orca_plugins_scaffold` | Valider un fichier et créer un nouveau plugin |
| `orca_plugins_search` | Rechercher dans le catalogue Orca Cloud |
| `orca_memory` | Mémoire locale de l'agent |

## Liens

- GitHub : https://github.com/ildargiv/orca-plugin-mcp
- Site : https://ildargiv.github.io/orca-plugin-mcp/
- Hub de plugins Orca : https://cloud.orcaslicer.com/app/plugins/plugin-hub

Licence MIT © 2026 ildargiv. La documentation complète est dans [README.md](README.md) (anglais).
