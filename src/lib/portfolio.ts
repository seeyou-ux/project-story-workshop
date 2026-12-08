import type { PortfolioStyle, Project } from "../types";
import { generateResume } from "./generate";
import { cnSpace } from "./spacing";

export const PORTFOLIO_STYLES: Array<{ id: PortfolioStyle; label: string; desc: string }> = [
  { id: "academic", label: "简洁学术", desc: "衬线标题、单栏、白底少装饰，像一页学术简历" },
  { id: "showcase", label: "作品展示", desc: "大图优先的卡片布局，突出界面与交互" },
  { id: "onepage", label: "单页投递", desc: "紧凑一行一事，控制在一张 A4 内，适合打印" },
];

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 没有截图时的界面示意，不留空 */
function placeholderSvg(name: string): string {
  const label = name.length > 14 ? name.slice(0, 14) + "…" : name;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 460" font-family="sans-serif">
    <rect width="760" height="460" fill="#f5f5f4"/>
    <rect x="30" y="30" width="700" height="400" rx="10" fill="#ffffff" stroke="#e7e5e4"/>
    <rect x="30" y="30" width="700" height="48" rx="10" fill="#e7e5e4"/>
    <rect x="60" y="110" width="220" height="150" rx="8" fill="#f5f5f4"/>
    <rect x="300" y="110" width="400" height="24" rx="6" fill="#e7e5e4"/>
    <rect x="300" y="150" width="340" height="24" rx="6" fill="#f5f5f4"/>
    <rect x="300" y="190" width="370" height="24" rx="6" fill="#f5f5f4"/>
    <rect x="60" y="290" width="640" height="24" rx="6" fill="#f5f5f4"/>
    <rect x="60" y="330" width="560" height="24" rx="6" fill="#f5f5f4"/>
    <text x="380" y="404" font-size="16" fill="#57534e" text-anchor="middle">${esc(label)} · 界面示意</text>
  </svg>`;
}

function imagesHtml(p: Project, cls: string): string {
  const items = p.screenshots.length
    ? p.screenshots.map((s) => `<img src="${s.dataUrl}" alt="${esc(p.name)}：${esc(s.name)}" />`)
    : [`<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(placeholderSvg(p.name || "项目界面"))}" alt="界面示意" />`];
  return `<div class="${cls}">${items.join("")}</div>`;
}

const PRINT_CSS = `
@media print {
  body { background: #fff !important; }
  .wrap, .card { border: none !important; box-shadow: none !important; }
  .card { break-inside: avoid; }
  a { color: inherit; text-decoration: none; }
}`;

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
img{max-width:100%;display:block;border-radius:6px}
${PRINT_CSS}`;

const SERIF = "Georgia,'Songti SC','STSong','SimSun',serif";
const SANS = "-apple-system,'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans SC',sans-serif";

const ACADEMIC_CSS = `
body{font-family:${SERIF};color:#1c1917;background:#fff;line-height:1.85;font-size:15px}
.wrap{max-width:700px;margin:0 auto;padding:52px 28px}
h1{font-size:24px;font-weight:700;letter-spacing:1px}
.rule{border-bottom:2px solid #1c1917;margin:14px 0 30px}
.project{margin-bottom:30px}
.project h3{font-size:17px}
.meta{color:#57534e;font-size:13px;margin:2px 0 6px}
.story p{margin:4px 0;text-align:justify}
.story b{font-weight:700}
.shots{display:flex;gap:12px;margin-top:10px}
.shots img{width:calc(50% - 6px);border:1px solid #e7e5e4}
footer{color:#57534e;font-size:12px;text-align:center;margin-top:36px}
@media print{.wrap{padding:0}}`;

const SHOWCASE_CSS = `
body{font-family:${SANS};color:#1c1917;background:#f5f5f4;line-height:1.7;font-size:15px}
.wrap{max-width:920px;margin:0 auto;padding:44px 20px}
h1{font-size:28px;font-weight:700;letter-spacing:-.5px}
.sub{color:#57534e;margin:8px 0 32px}
.card{margin-bottom:28px;padding:20px 20px 24px;background:#fff;border-radius:12px;border:1px solid #e7e5e4;box-shadow:0 1px 4px rgba(0,0,0,.05)}
.shots{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.shots img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:8px;border:1px solid #e7e5e4;background:#fafaf9}
.card h3{font-size:19px;margin:18px 0 2px}
.meta{color:#57534e;font-size:13px}
.story{margin-top:12px}
.story p{margin:6px 0;text-align:justify;color:#44403c}
.story b{display:inline-block;font-weight:600;font-size:12px;color:#1c1917;background:#f5f5f4;border-radius:4px;padding:1px 8px;margin-right:8px;vertical-align:2px}
.chips{margin-top:12px}
.chips span{display:inline-block;font-size:12px;color:#57534e;border:1px solid #e7e5e4;border-radius:4px;padding:2px 10px;margin:3px 6px 0 0}
footer{color:#57534e;font-size:12px;text-align:center;margin-top:32px}
@media (max-width:560px){.shots{grid-template-columns:1fr}}`;

const ONEPAGE_CSS = `
body{font-family:${SANS};color:#1c1917;background:#fff;line-height:1.5;font-size:12.5px}
.wrap{max-width:800px;margin:0 auto;padding:34px 38px}
h1{font-size:18px;letter-spacing:1px}
.rule{border-bottom:1.5px solid #1c1917;margin:8px 0 16px}
.project{margin-bottom:13px}
.title{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.title h3{font-size:13.5px;white-space:nowrap}
.title .period{color:#57534e;font-size:11.5px;white-space:nowrap}
.role{color:#57534e;font-size:11.5px;margin:1px 0 3px}
ul{margin:2px 0 0 15px}
li{margin:1px 0}
.stack{color:#57534e;font-size:11.5px;margin-top:2px}
footer{color:#57534e;font-size:10.5px;text-align:center;margin-top:20px}
@page{size:A4;margin:14mm}`;

const STYLE_CSS: Record<PortfolioStyle, string> = {
  academic: ACADEMIC_CSS,
  showcase: SHOWCASE_CSS,
  onepage: ONEPAGE_CSS,
};

function storyParagraphs(p: Project, labelSep: string): string {
  const rows: Array<[string, string]> = [
    ["问题", p.story.problem],
    ["行动", p.story.action],
    ["结果", p.story.result],
  ];
  return `<div class="story">${rows
    .filter(([, v]) => v.trim())
    .map(([k, v]) => `<p><b>${k}</b>${labelSep}${esc(cnSpace(v))}</p>`)
    .join("")}</div>`;
}

function bodyProjects(projects: Project[], style: PortfolioStyle): string {
  return projects
    .map((p) => {
      const meta = [p.role, p.period].filter(Boolean).map(esc).join(" · ");
      if (style === "academic") {
        return `<section class="project">
  <h3>${esc(p.name)}</h3>
  <p class="meta">${meta}</p>
  ${storyParagraphs(p, "　")}
  ${p.screenshots.length ? imagesHtml(p, "shots") : ""}
</section>`;
      }
      if (style === "showcase") {
        const chips = p.cards.stack
          ? `<div class="chips">${p.cards.stack
              .split("、")
              .map((t) => `<span>${esc(t)}</span>`)
              .join("")}</div>`
          : "";
        return `<section class="card">
  ${imagesHtml(p, "shots")}
  <h3>${esc(p.name)}</h3>
  <p class="meta">${meta}</p>
  ${storyParagraphs(p, " ")}
  ${chips}
</section>`;
      }
      // 单页投递：角色、时间与要点严格分行，要点用简历式短句
      const entry = generateResume(p, "");
      return `<section class="project">
  <div class="title"><h3>${esc(p.name)}</h3><span class="period">${esc(p.period)}</span></div>
  <p class="role">${esc(p.role)}</p>
  <ul>${entry.bullets.map((b) => `<li>${esc(cnSpace(b))}</li>`).join("")}</ul>
  ${p.cards.stack ? `<p class="stack">技术：${esc(p.cards.stack)}</p>` : ""}
</section>`;
    })
    .join("\n");
}

export function buildPortfolioHtml(projects: Project[], style: PortfolioStyle): string {
  const generated = new Date().toLocaleDateString("zh-CN");
  const head = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>项目作品集</title>
<style>${BASE_CSS}${STYLE_CSS[style]}</style>
</head>`;
  const sub = `<p class="sub">共 ${projects.length} 个项目 · ${generated}</p>`;
  const body =
    style === "academic"
      ? `<h1>项目作品集</h1><div class="rule"></div>`
      : style === "showcase"
        ? `<h1>项目作品集</h1>${sub}`
        : `<h1>项目作品集</h1><div class="rule"></div>`;
  return `${head}
<body>
<div class="wrap">
${body}
${bodyProjects(projects, style)}
<footer>项目故事工坊生成 · ${generated}</footer>
</div>
</body>
</html>`;
}

export function downloadPortfolio(html: string, filename = "项目作品集.html") {
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
