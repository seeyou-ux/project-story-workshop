import type { Project } from "../types";
import { cnSpace } from "./spacing";

export interface Profile {
  name: string;
  school: string;
  major: string;
  grade: string;
  /** 教育起止时间，选填，如 2023.09 – 2027.06 */
  eduPeriod: string;
  phone: string;
  email: string;
  /** 自我评价，选填 */
  summary: string;
}

export const emptyProfile: Profile = {
  name: "",
  school: "",
  major: "",
  grade: "",
  eduPeriod: "",
  phone: "",
  email: "",
  summary: "",
};

export const PROFILE_FIELDS: Array<{ key: keyof Profile; label: string; ph: string }> = [
  { key: "name", label: "姓名", ph: "例：张三" },
  { key: "school", label: "学校", ph: "例：××大学" },
  { key: "major", label: "专业", ph: "例：计算机科学与技术" },
  { key: "grade", label: "年级", ph: "例：本科大三在读" },
  { key: "eduPeriod", label: "教育起止时间", ph: "例：2023.09 – 2027.06" },
  { key: "phone", label: "手机", ph: "例：138-0000-0000" },
  { key: "email", label: "邮箱", ph: "例：zhang@example.com" },
];

const PKEY = "project-story-workshop-profile";
const PHKEY = "project-story-workshop-photo";

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(PKEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Profile> & { contact?: string };
      const p = { ...emptyProfile, ...parsed };
      // 旧版「邮箱或电话」自动迁移到拆分后的新栏，不让用户重填
      const old = (parsed.contact ?? "").trim();
      if (old && !p.phone.trim() && !p.email.trim()) {
        if (old.includes("@")) p.email = old;
        else p.phone = old;
      }
      return p;
    }
  } catch {
    /* 忽略损坏的本地数据 */
  }
  return emptyProfile;
}

export function saveProfile(p: Profile): void {
  try {
    localStorage.setItem(PKEY, JSON.stringify(p));
  } catch {
    /* 隐私模式下静默失败 */
  }
}

export function loadPhoto(): string {
  try {
    const v = localStorage.getItem(PHKEY);
    return v && v.startsWith("data:image/") ? v : "";
  } catch {
    return "";
  }
}

/** 导出/下载文件名：已填姓名时优先「姓名-岗位-学校」，缺的字段自动省略 */
export function exportFileName(p: Profile, jdLabel: string, base: string, ext = "html"): string {
  const clean = (s: string) => s.replace(/[\\/:*?"<>|]/g, "").trim();
  const nm = clean(p.name);
  if (!nm) return `${base}-${clean(jdLabel)}.${ext}`;
  return [nm, clean(jdLabel), clean(p.school)].filter(Boolean).join("-") + `.${ext}`;
}

/** 存证件照 data URL；超出配额时返回 false（页面内仍可用） */
export function savePhoto(dataUrl: string): boolean {
  try {
    if (dataUrl) localStorage.setItem(PHKEY, dataUrl);
    else localStorage.removeItem(PHKEY);
    return true;
  } catch {
    return false;
  }
}

/** 本地压缩：长边约 520px、JPEG，不上传任何服务器 */
export function compressPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png)$/.test(file.type)) {
      reject(new Error("只支持 jpg / png 图片，换一张试试。"));
      return;
    }
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("读取文件失败，请重试。"));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("图片加载失败，请换一张。"));
      img.onload = () => {
        const max = 520;
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * k));
        const h = Math.max(1, Math.round(img.height * k));
        const cv = document.createElement("canvas");
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext("2d");
        if (!ctx) {
          reject(new Error("当前浏览器不支持图片压缩。"));
          return;
        }
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(cv.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(fr.result);
    };
    fr.readAsDataURL(file);
  });
}

/** 从各项目技术栈卡片汇总去重的技能关键词 */
export function skillKeywords(ps: Project[]): string[] {
  const out: string[] = [];
  for (const p of ps)
    for (const t of p.cards.stack.split(/[、，,/／;；]+/)) {
      const s = t.trim();
      if (s && s.length <= 16 && !out.includes(s)) out.push(s);
    }
  return out;
}

/** 本地、可解释的技能分组（按关键词归入固定类别，未命中的进「其他」） */
const SKILL_GROUPS: Array<{ name: string; re: RegExp }> = [
  {
    name: "前端",
    re: /^(React|Vue|Angular|Svelte|Next\.js|Nuxt|HTML|CSS|Sass|Less|Tailwind|Bootstrap|TypeScript|JavaScript|小程序|Flutter|React Native|Redux|Zustand)$/i,
  },
  { name: "界面与组件", re: /Ant Design|Element Plus|Figma|Canvas|Three\.js/i },
  { name: "可视化", re: /Chart\.js|ECharts|^D3$|Matplotlib|PapaParse/i },
  {
    name: "后端与数据库",
    re: /Node\.js|Express|Koa|Nest\.js|Django|Flask|FastAPI|^Java$|Spring|MySQL|PostgreSQL|SQLite|MongoDB|Redis|云函数|Firebase|Prisma|Sequelize|TypeORM/i,
  },
  {
    name: "数据与分析",
    re: /Python|Pandas|NumPy|SciPy|SQL|Excel|^R$|MATLAB|爬虫|Selenium|^Go$|统计/i,
  },
  { name: "算法与AI", re: /机器学习|深度学习|PyTorch|TensorFlow|scikit-learn|OpenCV/i },
  { name: "工程与工具", re: /Git|GitHub|Docker|Nginx|Linux|Vite|Webpack|AWS|Vercel|HTTP/i },
];

export function groupedSkills(skills: string[]): string {
  const used = new Set<string>();
  const parts: string[] = [];
  for (const g of SKILL_GROUPS) {
    const items = skills.filter((s) => g.re.test(s));
    items.forEach((s) => used.add(s));
    if (items.length) parts.push(`${g.name}：${items.join("、")}`);
  }
  const other = skills.filter((s) => !used.has(s));
  if (other.length) parts.push(`其他：${other.join("、")}`);
  return parts.join("；");
}

export interface ResumeBlock {
  name: string;
  role: string;
  period: string;
  bullets: string[];
}

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 简历正文（页面 / 材料包共用）；未填的字段直接不出现，不编造 */
export function resumeBodyHtml(
  profile: Profile,
  jdLabel: string,
  skills: string[],
  blocks: ResumeBlock[],
  photo = ""
): string {
  const contact = [profile.phone.trim(), profile.email.trim()].filter(Boolean).join("　|　");
  const headL = [
    profile.name.trim() ? `<p class="r-name">${esc(profile.name)}</p>` : "",
    `<p class="r-intent">意向岗位：${esc(jdLabel)}</p>`,
    contact ? `<p class="r-contact">${esc(contact)}</p>` : "",
  ].join("");
  const head = `<div class="r-head"><div>${headL}</div>${
    photo ? `<img class="r-photo" alt="" src="${esc(photo)}" />` : ""
  }</div>`;
  const edu = [
    profile.eduPeriod.trim(),
    [profile.school, profile.major, profile.grade].filter((s) => s.trim()).join(" · "),
  ]
    .filter(Boolean)
    .join("　|　");
  const eduSec = edu ? `<h3>教育经历</h3><p class="r-line">${esc(edu)}</p>` : "";
  const sk = groupedSkills(skills);
  const skillSec = sk ? `<h3>专业技能</h3><p class="r-line">${esc(sk)}</p>` : "";
  const projSec = blocks.some((b) => b.bullets.length)
    ? `<h3>项目经历</h3>` +
      blocks
        .filter((b) => b.bullets.length)
        .map((b) => {
          const role = (b.role || "").trim();
          return `<div class="r-proj"><p class="r-proj-h"><b>${esc(
            b.name || "未命名项目"
          )}</b>${b.period.trim() ? `<span class="r-time">${esc(b.period)}</span>` : ""}</p>${
            role ? `<p class="r-role">${esc(role)}</p>` : ""
          }<ul>${b.bullets
            .map((x) => `<li>${esc(cnSpace(x))}</li>`)
            .join("")}</ul></div>`;
        })
        .join("")
    : '<p class="r-contact">还没有生成简历条目，先在上方选择岗位并生成。</p>';
  const summary = profile.summary.trim()
    ? `<h3>自我评价</h3><p class="r-line">${esc(profile.summary)}</p>`
    : "";
  return `${head}${eduSec}${skillSec}${projSec}${summary}`;
}

const R_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans SC',sans-serif;color:#1c1917;background:#fff;line-height:1.6;font-size:13px}
.wrap{max-width:720px;margin:0 auto;padding:36px 40px 28px}
.r-head{display:flex;justify-content:space-between;align-items:flex-start;gap:20px}
.r-name{font-size:24px;font-weight:700;letter-spacing:1px;line-height:1.3}
.r-intent{margin-top:8px;font-size:14px}
.r-contact{margin-top:4px;color:#57534e;font-size:12.5px}
.r-photo{width:118px;height:165px;object-fit:cover;border:1px solid #e7e5e4;border-radius:2px;flex:none}
h3{font-size:14px;font-weight:600;letter-spacing:.5px;margin:16px 0 6px;padding-bottom:4px;border-bottom:1px solid #e7e5e4}
.r-line{text-align:justify}
.r-proj{margin:8px 0}
.r-proj-h{display:flex;justify-content:space-between;align-items:baseline;gap:12px}
.r-proj-h b{font-size:14px}
.r-time{color:#57534e;font-size:12px;flex:none}
.r-role{color:#57534e;font-size:12px;margin-top:1px}
ul{margin:3px 0 0 1.2em}
li{margin:2px 0;text-align:justify}
@media print{.wrap{padding:0}body{font-size:12px}}
@page{size:A4;margin:14mm}
`;

export function buildResumeHtml(
  profile: Profile,
  jdLabel: string,
  skills: string[],
  blocks: ResumeBlock[],
  photo = ""
): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>简历 · ${esc(jdLabel)}</title>
<style>${R_CSS}</style>
</head>
<body>
<div class="wrap">
${resumeBodyHtml(profile, jdLabel, skills, blocks, photo)}
</div>
</body>
</html>`;
}

export function resumePlainText(
  profile: Profile,
  jdLabel: string,
  skills: string[],
  blocks: ResumeBlock[]
): string {
  const lines: string[] = [];
  if (profile.name.trim()) lines.push(profile.name.trim());
  lines.push(`意向岗位：${jdLabel}`);
  const contact = [profile.phone.trim(), profile.email.trim()].filter(Boolean).join(" | ");
  if (contact) lines.push(contact);
  const edu = [
    profile.eduPeriod.trim(),
    [profile.school, profile.major, profile.grade].filter((s) => s.trim()).join(" · "),
  ]
    .filter(Boolean)
    .join(" | ");
  if (edu) lines.push("", `教育经历：${edu}`);
  const sk = groupedSkills(skills);
  if (sk) lines.push(`专业技能：${sk}`);
  lines.push("", "项目经历");
  for (const b of blocks.filter((x) => x.bullets.length)) {
    lines.push(`${b.name || "未命名项目"}${b.period.trim() ? `（${b.period.trim()}）` : ""}`);
    if (b.role.trim()) lines.push(`角色：${b.role.trim()}`);
    for (const x of b.bullets) lines.push(`· ${x}`);
    lines.push("");
  }
  if (profile.summary.trim()) lines.push(`自我评价：${profile.summary.trim()}`);
  return lines.join("\n").trim();
}
