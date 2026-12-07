# orca-plugin-mcp

**OrcaSlicer のためのエージェント型 3D プリント：MCP でプラグインを管理。**

[English](README.md) · [すべての言語](README.md#translations)

`orca-plugin-mcp` は、AI エージェントに OrcaSlicer 2.5+ のプラグインシステムを操作させる MCP（Model Context Protocol）サーバーです。インストール済みプラグインの一覧、マニフェストと機能の検査、`.py` と `.whl` のインストール、プラグインまたは個別機能の有効化/無効化、安全なアンインストール、OrcaSlicer 同梱の Python によるコード検証、新しいプラグインの雛形生成、Orca Cloud プラグインハブの検索ができます。

## 機能

- ローカルプラグインのライフサイクル全体：一覧、詳細、インストール、有効化、無効化、アンインストール。
- 機能タイプの理解：script、pages、slicing-pipeline、printer-connection、resource-texture、resource-printer-asset。
- 本物の検証：PEP 723、`@orca.plugin`、`register_capability`、OrcaSlicer の Python による AST 解析（regex フォールバック付き）。
- wheel（`.whl`）対応、外部依存なし。
- プラグイン雛形の生成（`script`、`pages`、`post-processing`）。
- トークンによる Orca Cloud 検索、tags/OS/types フィルターとページング。
- ローカルなエージェントメモリ（完全に無効化可能）。
- 依存ゼロ、クロスプラットフォーム（Windows、macOS、Linux）、テストと CI 付き。

## 要件

- Node.js 18 以上。
- OrcaSlicer 2.5 以上。
- MCP 対応クライアント：OpenCode、Claude Desktop/Code、Cursor、Cline、Windsurf、MCP ブリッジ経由の ChatGPT/Codex。

## インストール

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

npm リリース後は `npx orca-plugin-mcp`。

## OpenCode への接続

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

## ツール

| ツール | 目的 |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | 環境、機能カタログ、プラグイン詳細 |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | インストール、有効化/無効化、アンインストール |
| `orca_plugins_validate`, `orca_plugins_scaffold` | ファイル検証と新規プラグイン作成 |
| `orca_plugins_search` | Orca Cloud カタログ検索 |
| `orca_memory` | ローカルなエージェントメモリ |

## リンク

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- ウェブサイト: https://ildargiv.github.io/orca-plugin-mcp/
- Orca プラグインハブ: https://cloud.orcaslicer.com/app/plugins/plugin-hub

MIT ライセンス © 2026 ildargiv。完全なドキュメントは英語の [README.md](README.md) にあります。
