# orca-plugin-mcp

**الطباعة ثلاثية الأبعاد الوكيلة لـ OrcaSlicer: إدارة الإضافات عبر MCP.**

[English](README.md) · [جميع اللغات](README.md#translations)

`orca-plugin-mcp` هو خادم MCP (Model Context Protocol) يمنح وكيل الذكاء الاصطناعي التحكم في نظام إضافات OrcaSlicer 2.5+: عرض الإضافات المثبّتة، فحص البيانات الوصفية والقدرات، تثبيت `.py` و`.whl`، تمكين أو تعطيل إضافة أو قدرة واحدة، إزالة آمنة، التحقق من الشيفرة باستخدام Python المضمّن في OrcaSlicer، إنشاء هيكل إضافة جديدة، والبحث في مركز إضافات Orca Cloud.

## المزايا

- دورة حياة كاملة للإضافات المحلية: العرض، الفحص، التثبيت، التمكين، التعطيل، الإزالة.
- فهم أنواع القدرات: script وpages وslicing-pipeline وprinter-connection وresource-texture وresource-printer-asset.
- تحقق حقيقي: PEP 723 و`@orca.plugin` و`register_capability` وتحليل AST عبر Python المضمّن في OrcaSlicer (مع الرجوع إلى regex).
- دعم حزم wheel (`.whl`) دون أي تبعيات.
- إنشاء هياكل إضافات جديدة (`script`، `pages`، `post-processing`).
- البحث في Orca Cloud برمز وصول، مع مرشحات الوسوم ونظام التشغيل والأنواع وتقسيم الصفحات.
- ذاكرة محلية للوكيل قابلة للتعطيل بالكامل.
- صفر تبعيات، متعدد المنصات (Windows وmacOS وLinux)، مع اختبارات وCI.

## المتطلبات

- Node.js 18 أو أحدث.
- OrcaSlicer 2.5 أو أحدث.
- أي عميل MCP: OpenCode وClaude Desktop/Code وCursor وCline وWindsurf وChatGPT/Codex عبر جسر MCP.

## التثبيت

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

بعد إصدار npm: `npx orca-plugin-mcp`.

## الاتصال بـ OpenCode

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

## الأدوات

| الأدوات | الغرض |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | البيئة ودليل القدرات وتفاصيل الإضافات |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | التثبيت والتمكين/التعطيل والإزالة |
| `orca_plugins_validate`, `orca_plugins_scaffold` | فحص ملف وإنشاء إضافة جديدة |
| `orca_plugins_search` | البحث في دليل Orca Cloud |
| `orca_memory` | ذاكرة الوكيل المحلية |

## الروابط

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- الموقع: https://ildargiv.github.io/orca-plugin-mcp/
- مركز إضافات Orca: https://cloud.orcaslicer.com/app/plugins/plugin-hub

رخصة MIT © 2026 ildargiv. الوثائق الكاملة بالإنجليزية: [README.md](README.md).
