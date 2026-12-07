# orca-plugin-mcp

**Агентная 3D-печать для OrcaSlicer: управление плагинами через MCP.**

[English](README.md) · [Все языки](README.md#translations)

`orca-plugin-mcp` — MCP-сервер (Model Context Protocol), который даёт ИИ-агенту контроль над системой плагинов OrcaSlicer 2.5+: список установленных плагинов, разбор манифестов и возможностей, установка `.py` и `.whl`, включение и отключение плагина или отдельной возможности, безопасное удаление, проверка кода через встроенный Python OrcaSlicer, генерация заготовок плагинов и поиск в каталоге Orca Cloud.

## Возможности

- Полный жизненный цикл локальных плагинов: список, сведения, установка, включение, отключение, удаление.
- Понимание типов возможностей: script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset.
- Реальная валидация: PEP 723, `@orca.plugin`, `register_capability`, AST-анализ через Python OrcaSlicer (с запасным regex-разбором).
- Поддержка wheel (`.whl`) без сторонних зависимостей.
- Генерация заготовок плагинов (`script`, `pages`, `post-processing`).
- Поиск в Orca Cloud по токену с фильтрами tags, OS, types и пагинацией.
- Локальная память агента с возможностью полного отключения.
- Ноль зависимостей, кроссплатформенность (Windows, macOS, Linux), тесты и CI.

## Требования

- Node.js 18+.
- OrcaSlicer 2.5+.
- Любой MCP-клиент: OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, ChatGPT/Codex через MCP-мост.

## Установка

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

После релиза в npm: `npx orca-plugin-mcp`.

## Подключение в OpenCode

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

## Инструменты

| Инструменты | Назначение |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | Окружение, каталог возможностей и сведения о плагинах |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | Установка, включение/отключение, удаление |
| `orca_plugins_validate`, `orca_plugins_scaffold` | Проверка файла и создание нового плагина |
| `orca_plugins_search` | Поиск в каталоге Orca Cloud |
| `orca_memory` | Локальная память агента |

## Ссылки

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- Сайт: https://ildargiv.github.io/orca-plugin-mcp/
- Каталог плагинов Orca: https://cloud.orcaslicer.com/app/plugins/plugin-hub

Лицензия MIT © 2026 ildargiv. Полное описание на английском: [README.md](README.md).
