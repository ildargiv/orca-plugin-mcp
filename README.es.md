# orca-plugin-mcp

**Impresión 3D agéntica para OrcaSlicer: gestiona plugins desde cualquier agente de IA vía MCP.**

[English](README.md) · [Todos los idiomas](README.md#translations)

`orca-plugin-mcp` es un servidor MCP (Model Context Protocol) que da a un agente de IA el control del sistema de plugins de OrcaSlicer 2.5+: listar plugins instalados, inspeccionar manifiestos y capacidades, instalar `.py` y `.whl`, activar o desactivar un plugin o una capacidad concreta, desinstalar de forma segura, validar el código con el Python incluido en OrcaSlicer, generar esqueletos de plugins y buscar en el catálogo de Orca Cloud.

## Características

- Ciclo de vida completo del plugin local: listar, inspeccionar, instalar, activar, desactivar, desinstalar.
- Conoce los tipos de capacidad: script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset.
- Validación real: PEP 723, `@orca.plugin`, `register_capability` y análisis AST con el Python de OrcaSlicer (con reserva a regex).
- Soporte de wheels (`.whl`) sin dependencias.
- Generación de esqueletos de plugins (`script`, `pages`, `post-processing`).
- Búsqueda en Orca Cloud con token, filtros de etiquetas, sistema operativo, tipos y paginación.
- Memoria local del agente, opcional y desactivable.
- Cero dependencias, multiplataforma (Windows, macOS, Linux), con pruebas y CI.

## Requisitos

- Node.js 18 o superior.
- OrcaSlicer 2.5 o superior.
- Cualquier cliente MCP: OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, ChatGPT/Codex mediante un puente MCP.

## Instalación

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

Tras el lanzamiento en npm: `npx orca-plugin-mcp`.

## Conectar en OpenCode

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

## Herramientas

| Herramientas | Propósito |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | Entorno, catálogo de capacidades y detalles de plugins |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | Instalar, activar/desactivar, desinstalar |
| `orca_plugins_validate`, `orca_plugins_scaffold` | Validar un archivo y crear un plugin nuevo |
| `orca_plugins_search` | Buscar en el catálogo de Orca Cloud |
| `orca_memory` | Memoria local del agente |

## Enlaces

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- Sitio: https://ildargiv.github.io/orca-plugin-mcp/
- Hub de plugins de Orca: https://cloud.orcaslicer.com/app/plugins/plugin-hub

Licencia MIT © 2026 ildargiv. La documentación completa está en [README.md](README.md) (inglés).
