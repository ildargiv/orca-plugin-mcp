// Lightweight client-side i18n for the landing page.
// Translates the hero and navigation; the full documentation is linked
// per language from the localized README files in the repository.

const EN = {
  h1a: "Agentic 3D printing,",
  h1b: "powered by MCP.",
  lead: "orca-plugin-mcp gives AI agents control of the OrcaSlicer plugin system: list, inspect, install, enable, disable, validate and scaffold plugins from Claude, ChatGPT/Codex, Cursor, OpenCode, Cline or any MCP-capable agent.",
  nav_features: "Features",
  nav_tools: "Tools",
  nav_screenshots: "Screenshots",
  nav_quickstart: "Quick start",
  nav_faq: "FAQ",
};

const META = {
  en: { name: "English" },
  ru: { name: "Русский", readme: "README.ru.md" },
  zh: { name: "中文", readme: "README.zh.md" },
  es: { name: "Español", readme: "README.es.md" },
  hi: { name: "हिन्दी", readme: "README.hi.md" },
  ar: { name: "العربية", readme: "README.ar.md", rtl: true },
  fr: { name: "Français", readme: "README.fr.md" },
  bn: { name: "বাংলা", readme: "README.bn.md" },
  pt: { name: "Português", readme: "README.pt.md" },
  ur: { name: "اردو", readme: "README.ur.md", rtl: true },
  id: { name: "Bahasa Indonesia", readme: "README.id.md" },
  de: { name: "Deutsch", readme: "README.de.md" },
  ja: { name: "日本語", readme: "README.ja.md" },
  ko: { name: "한국어", readme: "README.ko.md" },
  fa: { name: "فارسی", readme: "README.fa.md", rtl: true },
  tr: { name: "Türkçe", readme: "README.tr.md" },
  vi: { name: "Tiếng Việt", readme: "README.vi.md" },
};

const T = {
  ru: {
    h1a: "Агентная 3D-печать,", h1b: "на базе MCP.",
    lead: "orca-plugin-mcp даёт ИИ-агенту контроль над системой плагинов OrcaSlicer 2.5+: список, проверка, установка, включение и отключение, валидация и генерация заготовок плагинов из Claude, ChatGPT/Codex, Cursor, OpenCode, Cline или любого MCP-клиента.",
    nav_features: "Возможности", nav_tools: "Инструменты", nav_screenshots: "Скриншоты", nav_quickstart: "Быстрый старт", nav_faq: "Вопросы",
  },
  zh: {
    h1a: "智能体 3D 打印，", h1b: "由 MCP 驱动。",
    lead: "orca-plugin-mcp 让 AI 智能体控制 OrcaSlicer 2.5+ 插件系统：列出、检查、安装、启用、禁用、校验并生成插件骨架，支持 Claude、ChatGPT/Codex、Cursor、OpenCode、Cline 等任意 MCP 客户端。",
    nav_features: "功能", nav_tools: "工具", nav_screenshots: "截图", nav_quickstart: "快速开始", nav_faq: "常见问题",
  },
  es: {
    h1a: "Impresión 3D agéntica,", h1b: "impulsada por MCP.",
    lead: "orca-plugin-mcp da a los agentes de IA el control del sistema de plugins de OrcaSlicer 2.5+: listar, inspeccionar, instalar, activar, desactivar, validar y generar esqueletos de plugins desde Claude, ChatGPT/Codex, Cursor, OpenCode, Cline o cualquier cliente MCP.",
    nav_features: "Características", nav_tools: "Herramientas", nav_screenshots: "Capturas", nav_quickstart: "Inicio rápido", nav_faq: "Preguntas",
  },
  hi: {
    h1a: "एजेंटिक 3D प्रिंटिंग,", h1b: "MCP से संचालित।",
    lead: "orca-plugin-mcp AI एजेंट को OrcaSlicer 2.5+ प्लगइन सिस्टम पर नियंत्रण देता है: Claude, ChatGPT/Codex, Cursor, OpenCode, Cline या किसी भी MCP क्लाइंट से प्लगइन की सूची, जाँच, इंस्टॉल, चालू/बंद, सत्यापन और ढाँचा बनाना।",
    nav_features: "विशेषताएँ", nav_tools: "टूल्स", nav_screenshots: "स्क्रीनशॉट", nav_quickstart: "त्वरित शुरुआत", nav_faq: "सामान्य प्रश्न",
  },
  ar: {
    h1a: "طباعة ثلاثية الأبعاد وكيلة،", h1b: "مدعومة بـ MCP.",
    lead: "يمنح orca-plugin-mcp وكلاء الذكاء الاصطناعي التحكم في نظام إضافات OrcaSlicer 2.5+: العرض، الفحص، التثبيت، التمكين والتعطيل، التحقق وإنشاء الهياكل من Claude وChatGPT/Codex وCursor وOpenCode وCline أو أي عميل MCP.",
    nav_features: "المزايا", nav_tools: "الأدوات", nav_screenshots: "لقطات الشاشة", nav_quickstart: "بدء سريع", nav_faq: "الأسئلة الشائعة",
  },
  fr: {
    h1a: "Impression 3D agentique,", h1b: "propulsée par MCP.",
    lead: "orca-plugin-mcp donne aux agents d'IA le contrôle du système de plugins d'OrcaSlicer 2.5+ : lister, inspecter, installer, activer, désactiver, valider et générer des squelettes de plugins depuis Claude, ChatGPT/Codex, Cursor, OpenCode, Cline ou tout client MCP.",
    nav_features: "Fonctionnalités", nav_tools: "Outils", nav_screenshots: "Captures", nav_quickstart: "Démarrage", nav_faq: "FAQ",
  },
  bn: {
    h1a: "এজেন্টিক 3D প্রিন্টিং,", h1b: "MCP দ্বারা চালিত।",
    lead: "orca-plugin-mcp AI এজেন্টকে OrcaSlicer 2.5+ প্লাগইন সিস্টেমের নিয়ন্ত্রণ দেয়: Claude, ChatGPT/Codex, Cursor, OpenCode, Cline বা যেকোনো MCP ক্লায়েন্ট থেকে তালিকা, পরীক্ষা, ইনস্টল, চালু/বন্ধ, যাচাই ও কাঠামো তৈরি।",
    nav_features: "বৈশিষ্ট্য", nav_tools: "টুল", nav_screenshots: "স্ক্রিনশট", nav_quickstart: "দ্রুত শুরু", nav_faq: "সাধারণ প্রশ্ন",
  },
  pt: {
    h1a: "Impressão 3D agêntica,", h1b: "movida por MCP.",
    lead: "orca-plugin-mcp dá aos agentes de IA o controle do sistema de plugins do OrcaSlicer 2.5+: listar, inspecionar, instalar, ativar, desativar, validar e gerar esqueletos de plugins via Claude, ChatGPT/Codex, Cursor, OpenCode, Cline ou qualquer cliente MCP.",
    nav_features: "Recursos", nav_tools: "Ferramentas", nav_screenshots: "Capturas", nav_quickstart: "Início rápido", nav_faq: "Perguntas",
  },
  ur: {
    h1a: "ایجنٹک 3D پرنٹنگ،", h1b: "MCP سے چلنے والی۔",
    lead: "orca-plugin-mcp AI ایجنٹ کو OrcaSlicer 2.5+ پلگ ان سسٹم پر کنٹرول دیتا ہے: Claude، ChatGPT/Codex، Cursor، OpenCode، Cline یا کسی بھی MCP کلائنٹ سے پلگ ان کی فہرست، معائنہ، تنصیب، فعال/غیر فعال، جانچ اور ڈھانچہ بنانا۔",
    nav_features: "خصوصیات", nav_tools: "ٹولز", nav_screenshots: "اسکرین شاٹس", nav_quickstart: "فوری آغاز", nav_faq: "عام سوالات",
  },
  id: {
    h1a: "Pencetakan 3D agentik,", h1b: "ditenagai MCP.",
    lead: "orca-plugin-mcp memberi agen AI kendali atas sistem plugin OrcaSlicer 2.5+: daftar, periksa, pasang, aktifkan, nonaktifkan, validasi, dan buat kerangka plugin dari Claude, ChatGPT/Codex, Cursor, OpenCode, Cline, atau klien MCP apa pun.",
    nav_features: "Fitur", nav_tools: "Alat", nav_screenshots: "Tangkapan layar", nav_quickstart: "Mulai cepat", nav_faq: "Tanya jawab",
  },
  de: {
    h1a: "Agentisches 3D-Drucken,", h1b: "angetrieben von MCP.",
    lead: "orca-plugin-mcp gibt KI-Agenten die Kontrolle über das Plugin-System von OrcaSlicer 2.5+: auflisten, prüfen, installieren, aktivieren, deaktivieren, validieren und Plugin-Gerüste erzeugen – aus Claude, ChatGPT/Codex, Cursor, OpenCode, Cline oder jedem MCP-fähigen Agenten.",
    nav_features: "Funktionen", nav_tools: "Werkzeuge", nav_screenshots: "Screenshots", nav_quickstart: "Schnellstart", nav_faq: "FAQ",
  },
  ja: {
    h1a: "エージェント型 3D プリント、", h1b: "MCP で動く。",
    lead: "orca-plugin-mcp は AI エージェントに OrcaSlicer 2.5+ のプラグインシステムを操作させます。Claude、ChatGPT/Codex、Cursor、OpenCode、Cline など任意の MCP クライアントから、一覧・検査・インストール・有効化/無効化・検証・雛形生成ができます。",
    nav_features: "機能", nav_tools: "ツール", nav_screenshots: "スクリーンショット", nav_quickstart: "クイックスタート", nav_faq: "よくある質問",
  },
  ko: {
    h1a: "에이전트형 3D 프린팅,", h1b: "MCP로 구동.",
    lead: "orca-plugin-mcp는 AI 에이전트가 OrcaSlicer 2.5+ 플러그인 시스템을 제어하도록 합니다. Claude, ChatGPT/Codex, Cursor, OpenCode, Cline 또는 모든 MCP 클라이언트에서 목록, 검사, 설치, 활성화/비활성화, 검증, 골격 생성을 할 수 있습니다.",
    nav_features: "기능", nav_tools: "도구", nav_screenshots: "스크린샷", nav_quickstart: "빠른 시작", nav_faq: "자주 묻는 질문",
  },
  fa: {
    h1a: "چاپ سه‌بعدی عاملی،", h1b: "با قدرت MCP.",
    lead: "orca-plugin-mcp کنترل سیستم افزونه‌های OrcaSlicer 2.5+ را به عامل‌های هوش مصنوعی می‌دهد: فهرست، بررسی، نصب، فعال/غیرفعال، اعتبارسنجی و ساخت اسکلت افزونه از Claude، ChatGPT/Codex، Cursor، OpenCode، Cline یا هر کلاینت MCP.",
    nav_features: "ویژگی‌ها", nav_tools: "ابزارها", nav_screenshots: "تصاویر", nav_quickstart: "شروع سریع", nav_faq: "پرسش‌ها",
  },
  tr: {
    h1a: "Ajan tabanlı 3D baskı,", h1b: "MCP ile güçlendirildi.",
    lead: "orca-plugin-mcp, yapay zeka ajanlarına OrcaSlicer 2.5+ eklenti sisteminin kontrolünü verir: Claude, ChatGPT/Codex, Cursor, OpenCode, Cline veya herhangi bir MCP istemcisinden listeleme, inceleme, yükleme, etkinleştirme/devre dışı bırakma, doğrulama ve iskelet oluşturma.",
    nav_features: "Özellikler", nav_tools: "Araçlar", nav_screenshots: "Ekran görüntüleri", nav_quickstart: "Hızlı başlangıç", nav_faq: "SSS",
  },
  vi: {
    h1a: "In 3D dạng tác tử,", h1b: "vận hành bởi MCP.",
    lead: "orca-plugin-mcp cho phép tác tử AI điều khiển hệ thống plugin của OrcaSlicer 2.5+: liệt kê, kiểm tra, cài đặt, bật/tắt, xác thực và tạo khung plugin từ Claude, ChatGPT/Codex, Cursor, OpenCode, Cline hoặc mọi ứng dụng MCP.",
    nav_features: "Tính năng", nav_tools: "Công cụ", nav_screenshots: "Ảnh chụp", nav_quickstart: "Bắt đầu nhanh", nav_faq: "Câu hỏi",
  },
};

const README_BASE = "https://github.com/ildargiv/orca-plugin-mcp/blob/main/";

function apply(code) {
  if (!META[code]) code = "en";
  const dict = code === "en" ? EN : { ...EN, ...(T[code] || {}) };
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key] !== undefined) el.textContent = dict[key];
  });
  document.documentElement.lang = code;
  document.documentElement.dir = META[code].rtl ? "rtl" : "ltr";
  const note = document.getElementById("langNote");
  if (note) {
    if (code !== "en" && META[code].readme) {
      note.hidden = false;
      note.innerHTML = `Full documentation in ${META[code].name}: <a href="${README_BASE + META[code].readme}" target="_blank" rel="noopener">${META[code].readme}</a>`;
    } else {
      note.hidden = true;
      note.textContent = "";
    }
  }
  const select = document.getElementById("langSelect");
  if (select && select.value !== code) select.value = code;
  try { localStorage.setItem("orca-lang", code); } catch {}
  const url = new URL(location.href);
  if (code === "en") url.searchParams.delete("lang");
  else url.searchParams.set("lang", code);
  history.replaceState(null, "", url);
}

document.addEventListener("DOMContentLoaded", () => {
  const select = document.getElementById("langSelect");
  const fromUrl = new URL(location.href).searchParams.get("lang");
  let saved = null;
  try { saved = localStorage.getItem("orca-lang"); } catch {}
  const code = fromUrl || saved || "en";
  if (select) {
    select.addEventListener("change", () => apply(select.value));
  }
  apply(code);
});
