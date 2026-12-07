# orca-plugin-mcp

**In 3D dạng tác tử cho OrcaSlicer: quản lý plugin qua MCP.**

[English](README.md) · [Tất cả ngôn ngữ](README.md#translations)

`orca-plugin-mcp` là một máy chủ MCP (Model Context Protocol) cho phép tác tử AI điều khiển hệ thống plugin của OrcaSlicer 2.5+: liệt kê plugin đã cài, kiểm tra manifest và khả năng, cài `.py` và `.whl`, bật/tắt một plugin hoặc một khả năng, gỡ cài đặt an toàn, xác thực mã bằng Python đi kèm của OrcaSlicer, tạo khung plugin mới và tìm kiếm trên trung tâm plugin Orca Cloud.

## Tính năng

- Vòng đời đầy đủ của plugin cục bộ: liệt kê, xem, cài, bật, tắt, gỡ.
- Hiểu các loại khả năng: script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset.
- Xác thực thật: PEP 723, `@orca.plugin`, `register_capability` và phân tích AST bằng Python của OrcaSlicer (dự phòng regex).
- Hỗ trợ wheel (`.whl`) không cần thư viện ngoài.
- Tạo khung plugin (`script`, `pages`, `post-processing`).
- Tìm kiếm Orca Cloud bằng token, lọc tags/OS/types và phân trang.
- Bộ nhớ tác tử cục bộ, có thể tắt hoàn toàn.
- Không phụ thuộc, đa nền tảng (Windows, macOS, Linux), có kiểm thử và CI.

## Yêu cầu

- Node.js 18 trở lên.
- OrcaSlicer 2.5 trở lên.
- Bất kỳ ứng dụng MCP nào: OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, ChatGPT/Codex qua cầu MCP.

## Cài đặt

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

Sau khi phát hành trên npm: `npx orca-plugin-mcp`.

## Kết nối trong OpenCode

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

## Công cụ

| Công cụ | Mục đích |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | Môi trường, danh mục khả năng và thông tin plugin |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | Cài, bật/tắt, gỡ |
| `orca_plugins_validate`, `orca_plugins_scaffold` | Xác thực tệp và tạo plugin mới |
| `orca_plugins_search` | Tìm kiếm danh mục Orca Cloud |
| `orca_memory` | Bộ nhớ tác tử cục bộ |

## Liên kết

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- Trang web: https://ildargiv.github.io/orca-plugin-mcp/
- Trung tâm plugin Orca: https://cloud.orcaslicer.com/app/plugins/plugin-hub

Giấy phép MIT © 2026 ildargiv. Tài liệu đầy đủ bằng tiếng Anh: [README.md](README.md).
