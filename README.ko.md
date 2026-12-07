# orca-plugin-mcp

**OrcaSlicer를 위한 에이전트형 3D 프린팅: MCP로 플러그인 관리.**

[English](README.md) · [모든 언어](README.md#translations)

`orca-plugin-mcp`는 AI 에이전트가 OrcaSlicer 2.5+ 플러그인 시스템을 제어하도록 해 주는 MCP(Model Context Protocol) 서버입니다. 설치된 플러그인 목록, 매니페스트와 기능 검사, `.py`/`.whl` 설치, 플러그인 또는 개별 기능 활성화/비활성화, 안전한 제거, OrcaSlicer 내장 Python으로 코드 검증, 새 플러그인 골격 생성, Orca Cloud 플러그인 허브 검색을 지원합니다.

## 기능

- 로컬 플러그인의 전체 수명 주기: 목록, 정보, 설치, 활성화, 비활성화, 제거.
- 기능 유형 이해: script, pages, slicing-pipeline, printer-connection, resource-texture, resource-printer-asset.
- 실제 검증: PEP 723, `@orca.plugin`, `register_capability`, OrcaSlicer의 Python을 통한 AST 분석(regex 대체).
- 외부 의존성 없는 wheel(`.whl`) 지원.
- 플러그인 골격 생성(`script`, `pages`, `post-processing`).
- 토큰으로 Orca Cloud 검색, tags/OS/types 필터와 페이지 이동.
- 로컬 에이전트 메모리, 완전히 끌 수 있음.
- 의존성 제로, 크로스 플랫폼(Windows, macOS, Linux), 테스트와 CI.

## 요구 사항

- Node.js 18 이상.
- OrcaSlicer 2.5 이상.
- 모든 MCP 클라이언트: OpenCode, Claude Desktop/Code, Cursor, Cline, Windsurf, MCP 브리지를 통한 ChatGPT/Codex.

## 설치

```bash
git clone https://github.com/ildargiv/orca-plugin-mcp.git
cd orca-plugin-mcp
node server.mjs
```

npm 출시 후: `npx orca-plugin-mcp`.

## OpenCode 연결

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

## 도구

| 도구 | 목적 |
| --- | --- |
| `orca_paths`, `orca_plugin_types`, `orca_plugins_list`, `orca_plugins_info`, `orca_knowledge` | 환경, 기능 카탈로그, 플러그인 정보 |
| `orca_plugins_install`, `orca_plugins_enable`, `orca_plugins_uninstall` | 설치, 활성화/비활성화, 제거 |
| `orca_plugins_validate`, `orca_plugins_scaffold` | 파일 검증과 새 플러그인 생성 |
| `orca_plugins_search` | Orca Cloud 카탈로그 검색 |
| `orca_memory` | 로컬 에이전트 메모리 |

## 링크

- GitHub: https://github.com/ildargiv/orca-plugin-mcp
- 웹사이트: https://ildargiv.github.io/orca-plugin-mcp/
- Orca 플러그인 허브: https://cloud.orcaslicer.com/app/plugins/plugin-hub

MIT 라이선스 © 2026 ildargiv. 전체 문서는 영어 [README.md](README.md)에 있습니다.
