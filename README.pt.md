# orca-plugin-mcp

**Impressão 3D agêntica para OrcaSlicer: gerencie plugins via MCP.**

[English](README.md) · [Todos os idiomas](README.md#translations)

`orca-plugin-mcp` é um servidor MCP (Model Context Protocol) que dá a um agente de IA o controle do sistema de plugins do OrcaSlicer 2.5+: listar plugins instalados, inspecionar manifestos e capacidades, instalar `.py` e `.whl`, ativar ou desativar um plugin ou uma capacidade, desinstalar com segurança, validar código com o Python embutido do OrcaSlicer, gerar esqueletos de plugins e buscar no catálogo do Orca Cloud.

## Recursos

- Ciclo de vida completo do plugin local: listar, inspecionar, instalar, ativar, desativar, desinstalar.
- Entende os tipos de capacidade: script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset.
- Validação real: PEP 723, `@orca.plugin`, `register_capability` e análise AST com o Python do OrcaSlicer (fallback para regex).
- Suporte a wheels (`.whl`) sem dependências.
- Geração de esqueletos de plugins (`script`, `pages`, `post-processing`).
- Busca no Orca Cloud com token, filtros de tags, sistema operacional, tipos e paginação.
- Memória local do agente, opcional e desativável.
- Zero dependências, multiplataforma (Windows, macOS, Linux), com testes e CI.

## Requisitos

- Node.js 18 ou superior.
- OrcaSlicer 2.5 ou superior.
- Qualquer cliente MCP: OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, ChatGPT/Codex via ponte MCP.

## Instalação

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

Após o lançamento no npm: `npx orca-plugin-mcp`.

## Conectar no OpenCode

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

## Ferramentas

| Ferramentas | Finalidade |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | Ambiente, catálogo de capacidades e detalhes dos plugins |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | Instalar, ativar/desativar, desinstalar |
| `orca_plugins_validate`, `orca_plugins_scaffold` | Validar um arquivo e criar um novo plugin |
| `orca_plugins_search` | Buscar no catálogo do Orca Cloud |
| `orca_memory` | Memória local do agente |

## Links

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- Site: https://ildargiv.github.io/orca-plugin-mcp/
- Hub de plugins Orca: https://cloud.orcaslicer.com/app/plugins/plugin-hub

Licença MIT © 2026 ildargiv. A documentação completa está em [README.md](README.md) (inglês).
