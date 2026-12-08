import type { Project, ProjectCards } from "../types";
import { isBanned } from "./spacing";

const TECH_KEYWORDS = [
  "React Native", "React", "Vue", "Nuxt", "Angular", "Svelte", "Next.js", "Vite",
  "Webpack", "TypeScript", "JavaScript", "HTML", "CSS", "Sass", "Less", "Tailwind",
  "Bootstrap", "Ant Design", "Element Plus", "Redux", "Zustand", "MobX",
  "Node.js", "Express", "Koa", "Nest.js", "Deno", "Bun",
  "Python", "Flask", "Django", "FastAPI", "Pandas", "NumPy", "Matplotlib", "SciPy",
  "Java", "Spring Boot", "Kotlin", "Android", "Go", "Golang", "Rust", "C++", "C#",
  "Swift", "iOS", "Flutter", "鸿蒙",
  "MySQL", "PostgreSQL", "SQLite", "MongoDB", "Redis", "Elasticsearch",
  "Prisma", "Sequelize", "TypeORM", "MyBatis",
  "Git", "GitHub", "Docker", "Nginx", "Linux", "AWS", "Firebase", "Vercel", "云函数",
  "REST", "GraphQL", "WebSocket", "Axios", "Fetch",
  "Chart.js", "ECharts", "D3", "PapaParse", "Three.js", "Canvas",
  "Jest", "Vitest", "Cypress", "Playwright",
  "机器学习", "深度学习", "PyTorch", "TensorFlow", "scikit-learn", "OpenCV",
  "爬虫", "Selenium", "Puppeteer",
  "单片机", "STM32", "Arduino", "树莓派", "MATLAB", "LabVIEW", "ROS",
  "小程序", "微信云开发", "Figma", "Blender", "Unity",
];

const ROLE_PATTERNS: RegExp[] = [
  /独立完成|独立设计|独立开发|一个人(做|完成|开发)/,
  /主导/,
  /牵头/,
  /(我)?主要负责|^负责|负责.{0,12}(部分|模块|开发|设计)/,
  /负责/,
  /组织/,
  /参与/,
  /协作|配合/,
];

/** 短但明确的角色说法：不该因字数少被判为「角色含糊」 */
export const CLEAR_ROLE =
  /^(?:我)?(?:独立(?:开发|完成|设计|负责|承担)[者人]?(?:全部|前后端|整个项目)?|一个人(?:做|开发|完成|承担|搞定)(?:完)?(?:全部|所有)?|独自(?:开发|完成|承担)|全栈独立(?:开发|负责)?)$/;

const NUMBER_UNIT =
  /\d+(?:\.\d+)?\s*(?:多|余)?\s*(?:天|周|月|年|件|人|次|名|组|款|分钟|小时|秒|元|百分比|%|％|倍|个|页面|接口|功能|数据点)/;

const RESULT_CUE =
  /找回|缩短|减少|提升|提高|降低|覆盖|帮助|上线|试用|访问|采用|推荐|获奖|节省|复用于|验证|用了|使用/;

const PROBLEM_CUE = /痛点|不便|麻烦|低效|效率低|分散|散落|手工|难以|无法|缺少|缺乏|问题/;

export const ACTION_VERB =
  /做|开发|实现|搭建|设计|完成|构建|封装|渲染|解析|接入|适配|优化|整理|编写|部署|爬取|训练|绘制|配置|沉淀/;

/** 汉字个数（英文和数字不计入），用于简历条目限长 */
export function cjkLen(s: string): number {
  return (s.match(/[\u4e00-\u9fff]/g) ?? []).length;
}

const HAS_NUM = /\d|[一二两三四五六七八九十百]/;

/** 「我做了个X / 用X写的」这类导入短句的回声小句：不应作为正文引用 */
export function isEchoClause(c: string, name: string): boolean {
  const t = c.trim();
  if (!t || HAS_NUM.test(t)) return false;
  return (
    /^(?:我)?做(?:了)?个/.test(t) ||
    /^用\s*[\w.+-]+\s*(?:写的|做的|搭的|实现的|开发)$/.test(t) ||
    (!!name && t.includes(name) && /^(?:我)?(?:做|写|搞|弄)/.test(t) && cjkLen(t) <= 14)
  );
}

/** 依次取小句拼成一行，控制汉字总数不超过 max */
export function head(cl: string[], max: number, sep = "，"): string {
  let line = "";
  for (const c of cl) {
    const next = line ? line + sep + c : c;
    if (cjkLen(next) > max) break;
    line = next;
  }
  return line || (cl[0] ?? "").trim();
}

const V_START = /^(先用|用|把|让|搭|开|实|接|渲|解|适|处|支|封|配|整|做|完|设|帮|实)/;

/** 把陈述小句改成动词开头，适合简历条目；只做去主语，不添加原文没有的词 */
export function verbStart(c: string): string {
  let s = c.trim().replace(/[。；;]+$/, "");
  const subj = s.match(/^(这个?项目|这个?工具|我们|我|页面|数据|技术|工具|后期|后来|最后|效果|共有|项目)(?=了|先|都|也|又|就|在|用|做|接|处|[：:]|\d)/);
  if (subj) s = s.slice(subj[0].length).replace(/^了/, "");
  s = s.replace(/^做了(?=[\u4e00-\u9fff])/, "做");
  if (V_START.test(s)) return s;
  const m2 = s.match(/(?:独立)?(开发|完成|搭建|实现|接入|渲染|解析|适配|处理|配置|支持|封装|编写|整理)/);
  const at = m2?.index ?? -1;
  if (at > 0 && at <= 6) s = s.slice(at);
  return s;
}

/** 数字结果小句：去引导主语，过长的“从…到…”句只留对比部分 */
export function cleanResult(c: string): string {
  let s = c.trim().replace(/^(?:共有|这个工具|这个项目|项目在|后来|最后)[，,]?\s*/, "");
  if (cjkLen(s) > 14) {
    const m = s.match(/[\u4e00-\u9fff]{2,4}从.+$/);
    if (m) s = m[0];
  }
  return s.trim();
}

export function splitLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^#+\s*/, "").trim())
    .filter((l) => l.length >= 2 && !/^-{3,}$/.test(l));
}

function cleanSentence(s: string): string {
  return s
    .replace(/^\s*(?:[-•*]|\d+[.、)])\s*/, "")
    .replace(/^[\s，,、：:；;]+/, "")
    .replace(/[。！？；;，,：:]+$/, "")
    .trim();
}

/** 先按行、再按句末标点切句；末尾的源文件摘要块不参与切句 */
export const DIGEST_HEAD = "【源文件信息（本地解析）】";

export function splitSentences(text: string): string[] {
  const di = text.indexOf(DIGEST_HEAD);
  if (di >= 0) text = text.slice(0, di);
  const out: string[] = [];
  for (const line of splitLines(text)) {
    for (const part of line.split(/(?<=[。！？；!?;])/)) {
      const s = cleanSentence(part);
      if (s.length >= 6) out.push(s);
    }
  }
  return out;
}

/** 短说明里的「做了个X / 写了个X」：把 X 抽出作项目名 */
const NAME_FROM_VERB =
  /(?:做了|写了|开发了|搭建了|实现了|搞了)(?:一个|一款|个|款)?([\u4e00-\u9fff][\u4e00-\u9fffA-Za-z0-9]{1,13})/;

export function extractTitle(text: string, fallback = ""): string {
  const lines = splitLines(text);
  for (const line of lines.slice(0, 5)) {
    const m = line.match(/项目名称[:：]\s*(.+)/);
    if (m) return m[1].trim();
  }
  const first = lines[0];
  if (first && first.length <= 40 && !/[。；;]/.test(first)) return first;
  for (const s of splitSentences(text)) {
    const m = s.match(NAME_FROM_VERB);
    if (!m) continue;
    const n = m[1]
      .replace(/^(?:的|了|个|些|点)+/, "")
      .replace(/(?:的|写法|实现)$/, "");
    if (n.length >= 2 && !/(?:事情|东西|问题|工作|活儿|一些)$/.test(n)) return n;
  }
  return fallback;
}

export function extractTech(text: string): string[] {
  const found: string[] = [];
  for (const tech of TECH_KEYWORDS) {
    const needle = tech.toLowerCase();
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(
      escaped + (/[a-z0-9.#]$/i.test(needle) ? "(?![a-z0-9+])" : ""),
      "i"
    );
    if (re.test(text)) found.push(tech);
  }
  // 长词已覆盖短词时只保留长词（React Native 覆盖 React）
  return found.filter(
    (t) => !found.some((o) => o !== t && o.toLowerCase().includes(t.toLowerCase()))
  );
}

export function extractRoleSentence(source: string, roleField: string): string {
  for (const s of splitSentences(source)) {
    if (!ROLE_PATTERNS.some((re) => re.test(s))) continue;
    const clause = s
      .split("，")
      .find((c) => ROLE_PATTERNS.some((re) => re.test(c)) && c.length >= 6);
    const picked = (clause ?? s).replace(/^这是/, "");
    return picked;
  }
  return roleField ? `我在项目中担任：${roleField}` : "";
}

function isStepLine(line: string): boolean {
  return /^\d+[.、)]\s*/.test(line) || /^[-•*]\s+/.test(line);
}

function numberSentences(sentences: string[]): string[] {
  return sentences.filter((s) => NUMBER_UNIT.test(s));
}

/** 从原文抽取四张可编辑卡片 */
export function extractCards(project: Project): ProjectCards {
  const text = project.source;
  const sentences = splitSentences(text);
  // 源文件摘要里的「功能要点」是有效动作素材，单独取出补进卡片
  const di = text.indexOf(DIGEST_HEAD);
  const featPts =
    di < 0
      ? []
      : (text.slice(di).match(/功能要点：(.+)/)?.[1] ?? "")
          .split("；")
          .map((s) => s.trim())
          .filter((s) => s.length >= 5)
          .slice(0, 8);

  const stack = [...new Set(extractTech(text))].join("、");

  // 角色只取用户填的或原文明说的，读不出就留空，交给补充提问来问
  const role = project.role.trim() || extractRoleSentence(text, "");

  const stepLines = splitLines(text)
    .filter(isStepLine)
    .map(cleanSentence)
    .filter((s) => s.length >= 6)
    .slice(0, 4);
  const actionSentences = sentences.filter(
    (s) =>
      ACTION_VERB.test(s) &&
      !PROBLEM_CUE.test(s) &&
      !ROLE_PATTERNS.some((re) => re.test(s)) &&
      !numberSentences([s]).length
  );
  const doneParts = [...stepLines];
  for (const s of actionSentences) {
    if (doneParts.length >= 4) break;
    if (!doneParts.some((d) => d.includes(s) || s.includes(d))) doneParts.push(s);
  }
  for (const s of featPts) {
    if (doneParts.length >= 8) break;
    if (!doneParts.some((d) => d.includes(s) || s.includes(d))) doneParts.push(s);
  }
  const done = doneParts.join("；");

  const resultParts = sentences
    .filter((s) => NUMBER_UNIT.test(s) && RESULT_CUE.test(s))
    .map((s) => s.replace(/^(?:效果|结果|成果|产出)[：:]/, ""));
  const harvest = sentences.find(
    (s) => /收获|学到|体验|理解|掌握|成长/.test(s) && !isBanned(s)
  );
  const result = [resultParts.slice(0, 3).join("；"), harvest].filter(Boolean).join("。");

  return { done, role, stack, result };
}
