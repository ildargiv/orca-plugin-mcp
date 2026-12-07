# orca-plugin-mcp

**OrcaSlicer için ajan tabanlı 3D baskı: eklentileri MCP üzerinden yönetin.**

[English](README.md) · [Tüm diller](README.md#translations)

`orca-plugin-mcp`, bir yapay zeka ajanına OrcaSlicer 2.5+ eklenti sistemini kontrol etme yeteneği veren bir MCP (Model Context Protocol) sunucusudur: yüklü eklentileri listeleme, manifest ve yetenekleri inceleme, `.py` ve `.whl` yükleme, bir eklentiyi veya tek bir yeteneği etkinleştirme/devre dışı bırakma, güvenli kaldırma, OrcaSlicer'ın dahili Python'u ile kodu doğrulama, yeni eklenti iskeleti oluşturma ve Orca Cloud eklenti merkezinde arama.

## Özellikler

- Yerel eklentinin tam yaşam döngüsü: listele, incele, yükle, etkinleştir, devre dışı bırak, kaldır.
- Yetenek türlerini anlar: script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset.
- Gerçek doğrulama: PEP 723, `@orca.plugin`, `register_capability` ve OrcaSlicer'ın Python'u ile AST analizi (regex yedeği).
- Wheel (`.whl`) desteği, harici bağımlılık yok.
- Eklenti iskeleti üretimi (`script`, `pages`, `post-processing`).
- Token ile Orca Cloud araması, tags/OS/types filtreleri ve sayfalama.
- Yerel ajan belleği, tamamen kapatılabilir.
- Sıfır bağımlılık, çok platformlu (Windows, macOS, Linux), testler ve CI.

## Gereksinimler

- Node.js 18 veya üzeri.
- OrcaSlicer 2.5 veya üzeri.
- Herhangi bir MCP istemcisi: OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, MCP köprüsü üzerinden ChatGPT/Codex.

## Kurulum

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

npm sürümünden sonra: `npx orca-plugin-mcp`.

## OpenCode'a bağlama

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

## Araçlar

| Araçlar | Amaç |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | Ortam, yetenek kataloğu ve eklenti ayrıntıları |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | Yükle, etkinleştir/devre dışı bırak, kaldır |
| `orca_plugins_validate`, `orca_plugins_scaffold` | Dosyayı doğrula ve yeni eklenti oluştur |
| `orca_plugins_search` | Orca Cloud kataloğunda ara |
| `orca_memory` | Yerel ajan belleği |

## Bağlantılar

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- Web sitesi: https://ildargiv.github.io/orca-plugin-mcp/
- Orca eklenti merkezi: https://cloud.orcaslicer.com/app/plugins/plugin-hub

MIT lisansı © 2026 ildargiv. Tam belgeler İngilizce [README.md](README.md) dosyasındadır.
