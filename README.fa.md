# orca-plugin-mcp

**چاپ سه‌بعدی عاملی برای OrcaSlicer: مدیریت افزونه‌ها از طریق MCP.**

[English](README.md) · [همه زبان‌ها](README.md#translations)

`orca-plugin-mcp` یک سرور MCP (Model Context Protocol) است که کنترل سیستم افزونه‌های OrcaSlicer 2.5+ را به یک عامل هوش مصنوعی می‌دهد: فهرست افزونه‌های نصب‌شده، بررسی مانیفست و قابلیت‌ها، نصب `.py` و `.whl`، فعال/غیرفعال کردن یک افزونه یا یک قابلیت، حذف ایمن، اعتبارسنجی کد با Python داخلی OrcaSlicer، ساخت اسکلت افزونه جدید و جست‌وجو در مرکز افزونه‌های Orca Cloud.

## ویژگی‌ها

- چرخه کامل افزونه محلی: فهرست، اطلاعات، نصب، فعال‌سازی، غیرفعال‌سازی، حذف.
- درک انواع قابلیت: script، pages، slicing-pipeline، printer-connection، resource-texture، resource-printer-asset.
- اعتبارسنجی واقعی: PEP 723، `@orca.plugin`، `register_capability` و تحلیل AST با Python همراه OrcaSlicer (با جایگزین regex).
- پشتیبانی از wheel (`.whl`) بدون هیچ وابستگی.
- ساخت اسکلت افزونه (`script`، `pages`، `post-processing`).
- جست‌وجوی Orca Cloud با توکن، فیلتر tags/OS/types و صفحه‌بندی.
- حافظه محلی عامل، قابل غیرفعال‌سازی کامل.
- بدون وابستگی، چندسکویی (Windows، macOS، Linux)، همراه با تست و CI.

## پیش‌نیازها

- Node.js 18 یا جدیدتر.
- OrcaSlicer 2.5 یا جدیدتر.
- هر کلاینت MCP: OpenCode، Claude Desktop/Code، Cursor، Cline، Windsurf، ChatGPT/Codex از طریق پل MCP.

## نصب

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

پس از انتشار npm: `npx orca-plugin-mcp`.

## اتصال در OpenCode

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

## ابزارها

| ابزار | هدف |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | محیط، کاتالوگ قابلیت‌ها و جزئیات افزونه |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | نصب، فعال/غیرفعال، حذف |
| `orca_plugins_validate`, `orca_plugins_scaffold` | بررسی فایل و ساخت افزونه جدید |
| `orca_plugins_search` | جست‌وجو در کاتالوگ Orca Cloud |
| `orca_memory` | حافظه محلی عامل |

## پیوندها

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- وب‌سایت: https://ildargiv.github.io/orca-plugin-mcp/
- مرکز افزونه‌های Orca: https://cloud.orcaslicer.com/app/plugins/plugin-hub

مجوز MIT © 2026 ildargiv. مستندات کامل به انگلیسی: [README.md](README.md).
