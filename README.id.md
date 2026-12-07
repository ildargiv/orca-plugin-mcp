# orca-plugin-mcp

**Pencetakan 3D agentik untuk OrcaSlicer: kelola plugin lewat MCP.**

[English](README.md) · [Semua bahasa](README.md#translations)

`orca-plugin-mcp` adalah server MCP (Model Context Protocol) yang memberi agen AI kendali atas sistem plugin OrcaSlicer 2.5+: daftar plugin terpasang, periksa manifes dan kemampuan, pasang `.py` dan `.whl`, aktifkan atau nonaktifkan plugin atau satu kemampuan, hapus dengan aman, validasi kode dengan Python bawaan OrcaSlicer, buat kerangka plugin baru, dan cari di hub plugin Orca Cloud.

## Fitur

- Siklus hidup plugin lokal lengkap: daftar, periksa, pasang, aktifkan, nonaktifkan, hapus.
- Memahami jenis kemampuan: script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset.
- Validasi nyata: PEP 723, `@orca.plugin`, `register_capability`, dan analisis AST melalui Python OrcaSlicer (cadangan regex).
- Dukungan wheel (`.whl`) tanpa dependensi.
- Pembuatan kerangka plugin (`script`, `pages`, `post-processing`).
- Pencarian Orca Cloud dengan token, filter tags/OS/types, dan paging.
- Memori agen lokal yang bisa dinonaktifkan.
- Tanpa dependensi, lintas platform (Windows, macOS, Linux), dengan tes dan CI.

## Kebutuhan

- Node.js 18 atau lebih baru.
- OrcaSlicer 2.5 atau lebih baru.
- Klien MCP apa pun: OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, ChatGPT/Codex melalui jembatan MCP.

## Instalasi

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

Setelah rilis npm: `npx orca-plugin-mcp`.

## Hubungkan di OpenCode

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

## Alat

| Alat | Tujuan |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | Lingkungan, katalog kemampuan, dan detail plugin |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | Pasang, aktifkan/nonaktifkan, hapus |
| `orca_plugins_validate`, `orca_plugins_scaffold` | Validasi berkas dan buat plugin baru |
| `orca_plugins_search` | Cari di katalog Orca Cloud |
| `orca_memory` | Memori agen lokal |

## Tautan

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- Situs: https://ildargiv.github.io/orca-plugin-mcp/
- Hub plugin Orca: https://cloud.orcaslicer.com/app/plugins/plugin-hub

Lisensi MIT © 2026 ildargiv. Dokumentasi lengkap dalam bahasa Inggris: [README.md](README.md).
