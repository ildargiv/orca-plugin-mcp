# orca-plugin-mcp

**OrcaSlicer-এর জন্য এজেন্টিক 3D প্রিন্টিং: MCP-এর মাধ্যমে প্লাগইন ব্যবস্থাপনা।**

[English](README.md) · [সব ভাষা](README.md#translations)

`orca-plugin-mcp` একটি MCP (Model Context Protocol) সার্ভার যা AI এজেন্টকে OrcaSlicer 2.5+ প্লাগইন সিস্টেমের নিয়ন্ত্রণ দেয়: ইনস্টল করা প্লাগইনের তালিকা, ম্যানিফেস্ট ও সক্ষমতা পরীক্ষা, `.py` ও `.whl` ইনস্টল, প্লাগইন বা একটি সক্ষমতা চালু/বন্ধ, নিরাপদে আনইনস্টল, OrcaSlicer-এর অন্তর্নির্মিত Python দিয়ে কোড যাচাই, নতুন প্লাগইনের কাঠামো তৈরি এবং Orca Cloud প্লাগইন হাবে অনুসন্ধান।

## বৈশিষ্ট্য

- লোকাল প্লাগইনের সম্পূর্ণ জীবনচক্র: তালিকা, তথ্য, ইনস্টল, চালু, বন্ধ, আনইনস্টল।
- সক্ষমতার ধরন বোঝে: script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset।
- প্রকৃত যাচাই: PEP 723, `@orca.plugin`, `register_capability`, এবং OrcaSlicer-এর Python দিয়ে AST বিশ্লেষণ (regex বিকল্প)।
- wheel (`.whl`) সমর্থন, কোনো তৃতীয় পক্ষের নির্ভরতা ছাড়াই।
- প্লাগইন কাঠামো তৈরি (`script`, `pages`, `post-processing`)।
- টোকেন দিয়ে Orca Cloud অনুসন্ধান, tags/OS/types ফিল্টার ও পেজিং।
- লোকাল এজেন্ট মেমরি, সম্পূর্ণ বন্ধ করার সুযোগ।
- শূন্য নির্ভরতা, ক্রস-প্ল্যাটফর্ম (Windows, macOS, Linux), টেস্ট ও CI।

## প্রয়োজনীয়তা

- Node.js 18 বা নতুন।
- OrcaSlicer 2.5 বা নতুন।
- যেকোনো MCP ক্লায়েন্ট: OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, MCP ব্রিজের মাধ্যমে ChatGPT/Codex।

## ইনস্টল

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

npm রিলিজের পরে: `npx orca-plugin-mcp`।

## OpenCode-এ সংযোগ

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

## টুল

| টুল | উদ্দেশ্য |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | পরিবেশ, সক্ষমতার ক্যাটালগ ও প্লাগইনের তথ্য |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | ইনস্টল, চালু/বন্ধ, আনইনস্টল |
| `orca_plugins_validate`, `orca_plugins_scaffold` | ফাইল যাচাই ও নতুন প্লাগইন তৈরি |
| `orca_plugins_search` | Orca Cloud ক্যাটালগ অনুসন্ধান |
| `orca_memory` | লোকাল এজেন্ট মেমরি |

## লিংক

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- ওয়েবসাইট: https://ildargiv.github.io/orca-plugin-mcp/
- Orca প্লাগইন হাব: https://cloud.orcaslicer.com/app/plugins/plugin-hub

MIT লাইসেন্স © 2026 ildargiv। সম্পূর্ণ ডকুমেন্টেশন ইংরেজিতে: [README.md](README.md)।
