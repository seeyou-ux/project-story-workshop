import type { SrcFile } from "../types";
import { cjkLen, DIGEST_HEAD, extractTech, splitLines } from "./extract";
import { uid } from "./uid";

/** 允许本地解析的文本文件后缀（zip 内同样按此过滤） */
const TEXT_EXT =
  /\.(?:md|markdown|txt|json|toml|mod|xml|gradle|js|jsx|ts|tsx|vue|py|java|go)$/i;

export const ACCEPT_ATTR =
  ".md,.markdown,.txt,.json,.toml,.mod,.xml,.gradle,.js,.jsx,.ts,.tsx,.vue,.py,.java,.go,.zip";

export const isScanableName = (name: string) => TEXT_EXT.test(name);

/** 单文件读取上限（字符）与文件数上限，超了截断/提示，不卡页面 */
export const FILE_CAP = 30;
const CHAR_CAP = 6000;

/** 依赖包名 → 能对本项目技术栈识别生效的显示名 */
const DEP_TECH: Record<string, string> = {
  react: "React",
  vue: "Vue",
  angular: "Angular",
  svelte: "Svelte",
  next: "Next.js",
  nuxt: "Nuxt",
  typescript: "TypeScript",
  javascript: "JavaScript",
  tailwindcss: "Tailwind",
  bootstrap: "Bootstrap",
  sass: "Sass",
  antd: "Ant Design",
  "element-plus": "Element Plus",
  echarts: "ECharts",
  "chart.js": "Chart.js",
  d3: "D3",
  papaparse: "PapaParse",
  three: "Three.js",
  axios: "Axios",
  express: "Express",
  koa: "Koa",
  vite: "Vite",
  webpack: "Webpack",
  pinia: "状态管理",
  redux: "Redux",
  firebase: "Firebase",
  pandas: "Pandas",
  numpy: "NumPy",
  matplotlib: "Matplotlib",
  scipy: "SciPy",
  flask: "Flask",
  django: "Django",
  fastapi: "FastAPI",
  requests: "requests",
  "opencv-python": "OpenCV",
  torch: "PyTorch",
  tensorflow: "TensorFlow",
  "scikit-learn": "scikit-learn",
  selenium: "Selenium",
  sqlalchemy: "SQLAlchemy",
};

// DIGEST_HEAD 与 extract.ts 共用同一常量（源文件摘要块标记）

/** README 里认作「功能句」的动词/名词信号 */
const FUNC_CUE =
  /导入|导出|生成|渲染|支持|处理|筛选|搜索|解析|统计|可视化|套用|展示|管理|上传|下载|清洗|转换|对比|画图|图表|模板/;

/** 解析单个文本文件（纯字符串处理，不执行任何脚本） */
export function scanFileText(path: string, raw: string): SrcFile {
  const truncated = raw.length > CHAR_CAP;
  const text = truncated ? raw.slice(0, CHAR_CAP) : raw;
  const f: SrcFile = {
    id: uid(),
    path,
    stack: [],
    title: "",
    points: [],
    modules: [],
    truncated,
  };
  const lower = path.toLowerCase();
  if (lower.endsWith("package.json")) {
    try {
      const j = JSON.parse(text) as {
        name?: unknown;
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      if (typeof j.name === "string") {
        const n = j.name.replace(/^@[^/]+\//, "").trim();
        if (/^[\w. -]{2,40}$/.test(n) && !/^(?:my-|test|app|demo)$/i.test(n)) f.title = n;
      }
      for (const d of [...Object.keys(j.dependencies ?? {}), ...Object.keys(j.devDependencies ?? {})]) {
        const disp = DEP_TECH[d.toLowerCase()];
        if (disp && !f.stack.includes(disp)) f.stack.push(disp);
      }
    } catch {
      for (const t of extractTech(text)) if (!f.stack.includes(t)) f.stack.push(t);
    }
  } else if (/(?:readme|\.md|\.markdown|\.txt)$/i.test(lower)) {
    const lines = splitLines(text);
    const first = lines[0] ?? "";
    if (first.length <= 40 && !/[。；;]/.test(first) && !/^readme/i.test(first)) f.title = first;
    for (const l of lines) {
      if (!/^(?:\d+[.、)]|[-•*])/.test(l)) continue;
      const c = l.replace(/^(?:\d+[.、)]|[-•*])\s*/, "").replace(/^[*\s]+/, "");
      if (cjkLen(c) >= 4 && c.length <= 70 && !f.points.includes(c) && f.points.length < 8)
        f.points.push(c);
    }
    // 标题下的普通句子只要在做功能描述，也收进要点
    for (const l of lines) {
      if (/^(?:\d+[.、)]|[-•*])/.test(l) || l === first) continue;
      if (!FUNC_CUE.test(l) || /^(?:这是|本项目|该项目)/.test(l)) continue;
      for (const part of l.split(/[。！？]/)) {
        const c = part.trim().replace(/^[：:，,、\s]+/, "");
        if (cjkLen(c) >= 6 && c.length <= 70 && !f.points.includes(c) && f.points.length < 8)
          f.points.push(c);
      }
    }
    for (const t of extractTech(text)) if (!f.stack.includes(t)) f.stack.push(t);
  } else if (/\.(?:js|jsx|ts|tsx|vue|py|java|go)$/i.test(lower)) {
    for (const m of text.matchAll(
      /export\s+(?:default\s+)?(?:async\s+)?(?:function|class|const)\s+([A-Za-z_$][\w$]{2,24})/g
    )) {
      const n = m[1];
      if (/^(?:main|index|default|utils?|types?)$/i.test(n)) continue;
      if (!f.modules.includes(n) && f.modules.length < 6) f.modules.push(n);
    }
    for (const m of text.matchAll(/path\s*:\s*["'`]([^"'`/]{1,20}[^"'`]*)["'`]/g)) {
      const r = m[1];
      if (r !== "/" && !f.modules.includes(r) && f.modules.length < 8) f.modules.push(r);
    }
    if (lower.endsWith(".vue") && !f.stack.includes("Vue")) f.stack.push("Vue");
    for (const t of extractTech(text).slice(0, 4))
      if (!f.stack.includes(t)) f.stack.push(t);
  } else {
    for (const t of extractTech(text)) if (!f.stack.includes(t)) f.stack.push(t);
  }
  return f;
}

/** 拼接进项目说明末尾的本地解析摘要；无信息时返回空串 */
export function buildDigest(files: SrcFile[]): string {
  const stack = [...new Set(files.flatMap((f) => f.stack))];
  const points = [...new Set(files.flatMap((f) => f.points))].slice(0, 8);
  const modules = [...new Set(files.flatMap((f) => f.modules))].slice(0, 8);
  const title = files.find((f) => f.title)?.title ?? "";
  if (!stack.length && !points.length && !modules.length && !title) return "";
  const lines = [
    DIGEST_HEAD,
    `来源文件：${files.map((f) => f.path.split("/").pop()).join("、")}（浏览器本地解析，未上传）`,
  ];
  if (title) lines.push(`项目名候选：${title}`);
  if (stack.length) lines.push(`技术栈：${stack.join("、")}`);
  if (points.length) lines.push(`功能要点：${points.join("；")}`);
  if (modules.length) lines.push(`源码模块：${modules.join("、")}`);
  return "\n\n" + lines.join("\n");
}

/** 去掉说明末尾的旧摘要块 */
export function stripDigest(src: string): string {
  const i = src.indexOf(DIGEST_HEAD);
  return i < 0 ? src : src.slice(0, i).replace(/\s+$/, "");
}

/** 摘要行「技术栈 …；功能要点 …」给导入页展示用 */
export function digestLine(files: SrcFile[]): string {
  const stack = [...new Set(files.flatMap((f) => f.stack))];
  const points = files.flatMap((f) => f.points).length;
  const modules = [...new Set(files.flatMap((f) => f.modules))];
  const parts: string[] = [];
  if (stack.length) parts.push(`技术栈 ${stack.join("、")}`);
  if (points) parts.push(`功能要点 ${points} 条`);
  if (modules.length) parts.push(`模块 ${modules.slice(0, 3).join("、")}${modules.length > 3 ? " 等" : ""}`);
  return parts.join("；");
}
