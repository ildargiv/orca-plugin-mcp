# orca-plugin-mcp

**OrcaSlicer के लिए एजेंटिक 3D प्रिंटिंग: MCP के ज़रिए प्लगइन प्रबंधन।**

[English](README.md) · [सभी भाषाएँ](README.md#translations)

`orca-plugin-mcp` एक MCP (Model Context Protocol) सर्वर है जो AI एजेंट को OrcaSlicer 2.5+ के प्लगइन सिस्टम पर नियंत्रण देता है: इंस्टॉल किए गए प्लगइन की सूची, मैनिफ़ेस्ट और क्षमताओं की जाँच, `.py` और `.whl` की इंस्टॉल, प्लगइन या किसी एक क्षमता को चालू/बंद करना, सुरक्षित अनइंस्टॉल, OrcaSlicer के अंतर्निहित Python से कोड की जाँच, नए प्लगइन का ढाँचा बनाना और Orca Cloud प्लगइन हब में खोज।

## विशेषताएँ

- लोकल प्लगइन का पूरा जीवनचक्र: सूची, जानकारी, इंस्टॉल, चालू, बंद, अनइंस्टॉल।
- क्षमता प्रकारों की समझ: script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset।
- असली सत्यापन: PEP 723, `@orca.plugin`, `register_capability`, और OrcaSlicer के Python से AST विश्लेषण (regex विकल्प)।
- wheel (`.whl`) समर्थन, बिना किसी तृतीय-पक्ष निर्भरता।
- प्लगइन ढाँचे बनाना (`script`, `pages`, `post-processing`)।
- टोकन से Orca Cloud खोज, tags/OS/types फ़िल्टर और पेजिंग।
- लोकल एजेंट मेमोरी, जिसे पूरी तरह बंद किया जा सकता है।
- शून्य निर्भरता, क्रॉस-प्लेटफ़ॉर्म (Windows, macOS, Linux), टेस्ट और CI।

## आवश्यकताएँ

- Node.js 18 या नया।
- OrcaSlicer 2.5 या नया।
- कोई भी MCP क्लाइंट: OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, MCP ब्रिज के ज़रिए ChatGPT/Codex।

## इंस्टॉल

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

npm रिलीज़ के बाद: `npx orca-plugin-mcp`।

## OpenCode में कनेक्ट करें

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

## टूल्स

| टूल्स | उद्देश्य |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | वातावरण, क्षमता कैटलॉग और प्लगइन विवरण |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | इंस्टॉल, चालू/बंद, अनइंस्टॉल |
| `orca_plugins_validate`, `orca_plugins_scaffold` | फ़ाइल जाँचें और नया प्लगइन बनाएँ |
| `orca_plugins_search` | Orca Cloud कैटलॉग खोजें |
| `orca_memory` | लोकल एजेंट मेमोरी |

## लिंक

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- वेबसाइट: https://ildargiv.github.io/orca-plugin-mcp/
- Orca प्लगइन हब: https://cloud.orcaslicer.com/app/plugins/plugin-hub

MIT लाइसेंस © 2026 ildargiv। पूरा दस्तावेज़ अंग्रेज़ी में: [README.md](README.md)।
