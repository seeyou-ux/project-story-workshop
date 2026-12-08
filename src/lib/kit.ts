import type { InterviewQA, Project, ResumeEntry, StorySections } from "../types";
import { generateStory } from "./generate";
import { cnSpace } from "./spacing";

export interface KitBlock {
  project: Project;
  entry: ResumeEntry;
  qas: InterviewQA[];
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function storyOf(p: Project): StorySections {
  return p.story.problem.trim() || p.story.action.trim() || p.story.result.trim()
    ? p.story
    : generateStory(p);
}

const KIT_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans SC',sans-serif;color:#1c1917;background:#fff;line-height:1.8;font-size:15px}
.wrap{max-width:720px;margin:0 auto;padding:48px 28px 40px}
h1{font-size:22px;letter-spacing:.5px}
.job{color:#57534e;font-size:14px;margin-top:4px}
.rule{border-bottom:2px solid #1c1917;margin:14px 0 28px}
h2{font-size:17px;margin:26px 0 4px}
.meta{color:#57534e;font-size:13px;margin-bottom:10px}
h3{font-size:14px;color:#57534e;font-weight:600;margin:18px 0 6px}
.story p{margin:4px 0;text-align:justify}
.story b{font-weight:700}
.letter-p{margin:8px 0;text-align:justify}
ul.bullets{margin:4px 0 0 1.2em}
ul.bullets li{margin:3px 0}
ol.qa{margin:4px 0 0 1.4em}
ol.qa>li{margin:10px 0}
ol.qa p{font-weight:600}
ol.qa ul{margin:4px 0 0 1.2em;font-size:14px;color:#44403c}
ol.qa ul li{margin:2px 0}
.resume .r-head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px}
.resume .r-name{font-size:20px;font-weight:700;line-height:1.3}
.resume .r-intent{margin-top:6px;font-size:14px;color:#1c1917}
.resume .r-contact{margin-top:3px;color:#57534e;font-size:12.5px}
.resume .r-photo{width:105px;height:147px;object-fit:cover;border:1px solid #e7e5e4;border-radius:2px;flex:none}
.resume h3{font-size:14px;color:#1c1917;font-weight:600;margin:14px 0 5px;padding-bottom:3px;border-bottom:1px solid #e7e5e4}
.resume .r-proj{margin:7px 0}
.resume .r-proj-h{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.resume .r-proj-h b{font-size:14.5px}
.resume .r-time{color:#57534e;font-size:12px;flex:none}
.resume .r-role{color:#57534e;font-size:12px;margin-top:1px}
.resume .r-line{text-align:justify}
.resume ul{margin:3px 0 0 1.2em}
.resume li{margin:2px 0}
footer{color:#57534e;font-size:12px;text-align:center;margin-top:36px}
section{break-inside:avoid}
@media print{.wrap{padding:0}body{font-size:12.5px}}
`;

export function buildKitHtml(
  jdLabel: string,
  blocks: KitBlock[],
  resumeInner = "",
  letterParas: string[] = []
): string {
  const generated = new Date().toLocaleDateString("zh-CN");
  const body = blocks
    .map((b) => {
      const p = b.project;
      const st = storyOf(p);
      const meta = [p.role, p.period].filter(Boolean).map(esc).join(" · ");
      const storyRows: Array<[string, string]> = [
        ["问题", st.problem],
        ["行动", st.action],
        ["结果", st.result],
      ];
      const story = storyRows
        .filter(([, v]) => v.trim())
        .map(([k, v]) => `<p><b>${k}</b>　${esc(cnSpace(v))}</p>`)
        .join("");
      const bullets = b.entry.bullets.length
        ? `<ul class="bullets">${b.entry.bullets.map((x) => `<li>${esc(cnSpace(x))}</li>`).join("")}</ul>`
        : "";
      const qa = b.qas.length
        ? `<ol class="qa">${b.qas
            .map(
              (q, i) =>
                `<li><p>Q${i + 1}　${esc(cnSpace(q.question))}</p><ul>${q.points
                  .map((pt) => `<li>${esc(cnSpace(pt))}</li>`)
                  .join("")}</ul></li>`
            )
            .join("")}</ol>`
        : "";
      return `<section>
<h2>${esc(p.name || "未命名项目")}</h2>
<p class="meta">${meta}</p>
<h3>项目故事</h3>
<div class="story">${story}</div>
${bullets ? '<h3>简历条目</h3>' + bullets : ""}
${qa ? '<h3>面试预演</h3>' + qa : ""}
</section>`;
    })
    .join("\n");
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>投递材料 · ${esc(jdLabel)}</title>
<style>${KIT_CSS}</style>
</head>
<body>
<div class="wrap">
<h1>投递材料包</h1>
<p class="job">目标岗位：${esc(jdLabel)} · ${generated}</p>
<div class="rule"></div>
${resumeInner ? `<section class="resume"><h2>一页简历</h2>${resumeInner}</section>` : ""}
${letterParas.length
    ? `<section><h2>求职信</h2>${letterParas
        .map((t) => `<p class="letter-p">${esc(t)}</p>`)
        .join("")}</section>`
    : ""}
${body}
</div>
</body>
</html>`;
}

export function downloadKit(html: string, filename: string) {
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
