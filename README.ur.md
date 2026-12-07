# orca-plugin-mcp

**OrcaSlicer کے لیے ایجنٹک 3D پرنٹنگ: MCP کے ذریعے پلگ ان کا انتظام۔**

[English](README.md) · [تمام زبانیں](README.md#translations)

`orca-plugin-mcp` ایک MCP (Model Context Protocol) سرور ہے جو AI ایجنٹ کو OrcaSlicer 2.5+ کے پلگ ان سسٹم پر کنٹرول دیتا ہے: نصب شدہ پلگ ان کی فہرست، مینی فیسٹ اور صلاحیتوں کا معائنہ، `.py` اور `.whl` کی تنصیب، پلگ ان یا کسی ایک صلاحیت کو فعال/غیر فعال کرنا، محفوظ اَن انسٹال، OrcaSlicer کے بلٹ اِن Python سے کوڈ کی جانچ، نئے پلگ ان کا ڈھانچہ بنانا اور Orca Cloud پلگ ان ہب میں تلاش۔

## خصوصیات

- مقامی پلگ ان کی مکمل زندگی: فہرست، معلومات، تنصیب، فعال کرنا، غیر فعال کرنا، اَن انسٹال۔
- صلاحیت کی اقسام سمجھتا ہے: script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset۔
- حقیقی جانچ: PEP 723، `@orca.plugin`، `register_capability`، اور OrcaSlicer کے Python سے AST تجزیہ (regex متبادل)۔
- wheel (`.whl`) کی حمایت، بغیر کسی تیسرے فریق کے انحصار کے۔
- پلگ ان کے ڈھانچے بنانا (`script`، `pages`، `post-processing`)۔
- ٹوکن سے Orca Cloud تلاش، tags/OS/types فلٹر اور صفحہ بندی۔
- مقامی ایجنٹ میموری، مکمل بند کرنے کی سہولت۔
- صفر انحصار، کراس پلیٹ فارم (Windows، macOS، Linux)، ٹیسٹ اور CI۔

## ضروریات

- Node.js 18 یا نیا۔
- OrcaSlicer 2.5 یا نیا۔
- کوئی بھی MCP کلائنٹ: OpenCode، Claude Desktop/Code، Cursor، Cline، Windsurf، MCP برج کے ذریعے ChatGPT/Codex۔

## تنصیب

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

npm ریلیز کے بعد: `npx orca-plugin-mcp`۔

## OpenCode میں جوڑیں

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

## ٹولز

| ٹولز | مقصد |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | ماحول، صلاحیتوں کی فہرست اور پلگ ان کی تفصیل |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | تنصیب، فعال/غیر فعال، اَن انسٹال |
| `orca_plugins_validate`, `orca_plugins_scaffold` | فائل جانچیں اور نیا پلگ ان بنائیں |
| `orca_plugins_search` | Orca Cloud فہرست میں تلاش |
| `orca_memory` | مقامی ایجنٹ میموری |

## روابط

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- ویب سائٹ: https://ildargiv.github.io/orca-plugin-mcp/
- Orca پلگ ان ہب: https://cloud.orcaslicer.com/app/plugins/plugin-hub

MIT لائسنس © 2026 ildargiv۔ مکمل دستاویزات انگریزی میں: [README.md](README.md)۔
