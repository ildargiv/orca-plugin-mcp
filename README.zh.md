# orca-plugin-mcp

**面向 OrcaSlicer 的智能体 3D 打印：通过 MCP 管理插件。**

[English](README.md) · [所有语言](README.md#translations)

`orca-plugin-mcp` 是一个 MCP（Model Context Protocol）服务器，让 AI 智能体控制 OrcaSlicer 2.5+ 的插件系统：列出已安装插件、解析清单与能力、安装 `.py` 和 `.whl`、启用或禁用插件或单个能力、安全卸载、使用 OrcaSlicer 自带的 Python 校验代码、生成插件骨架，并搜索 Orca Cloud 插件中心。

## 功能

- 完整的本地插件生命周期：列表、详情、安装、启用、禁用、卸载。
- 理解能力类型：script、pages、slicing-pipeline、printer-connection、resource-texture、resource-printer-asset。
- 真正的校验：PEP 723、`@orca.plugin`、`register_capability`，并通过 OrcaSlicer 的 Python 做 AST 分析（不可用时回退到正则）。
- 支持 wheel（`.whl`），无第三方依赖。
- 生成插件骨架（`script`、`pages`、`post-processing`）。
- 通过令牌搜索 Orca Cloud，支持 tags、OS、types 过滤与分页。
- 本地智能体记忆，可完全关闭。
- 零依赖、跨平台（Windows、macOS、Linux）、带测试和 CI。

## 环境要求

- Node.js 18+。
- OrcaSlicer 2.5+。
- 任意 MCP 客户端：OpenCode、Claude Desktop/Code、Cursor、Cline、Windsurf、通过 MCP 桥接的 ChatGPT/Codex。

## 安装

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

npm 发布后可用：`npx orca-plugin-mcp`。

## 在 OpenCode 中配置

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

## 工具

| 工具 | 用途 |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | 环境、能力目录与插件详情 |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | 安装、启用/禁用、卸载 |
| `orca_plugins_validate`, `orca_plugins_scaffold` | 校验文件与创建新插件 |
| `orca_plugins_search` | 搜索 Orca Cloud 目录 |
| `orca_memory` | 本地智能体记忆 |

## 链接

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- 网站: https://ildargiv.github.io/orca-plugin-mcp/
- Orca 插件中心: https://cloud.orcaslicer.com/app/plugins/plugin-hub

MIT 许可证 © 2026 ildargiv。完整英文说明见 [README.md](README.md)。
