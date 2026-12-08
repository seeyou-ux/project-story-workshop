import type { Project } from "../types";
import { CLEAR_ROLE, extractTech } from "./extract";

export type GapField = "name" | "result" | "role" | "done" | "period" | "detail";

export interface GapQuestion {
  field: GapField;
  label: string;
  q: string;
  ph: string;
}

const NUM = /\d|[一二两三四五六七八九十百]/;
const USE_CUE =
  /试用|访问|使用|用起来|采用|推荐|找回|缩短|节省|提升|提高|降低|覆盖|上线|验证|用了|复用于/;
/** 「开发 / 负责」这类只有空词的角色（不含「独立开发者」等有分工信息的说法） */
const VAGUE_ROLE =
  /^(?:我?(?:独立)?参与了?「.+」(?:的)?(?:开发|设计|制作)(?:工作)?|(?:开发|负责|参与|制作|设计|代码|编程)(?:人员|员|者)?(?:与(?:开发|设计))?)$/;
const ACTION =
  /做|开发|实现|搭建|设计|完成|构建|封装|渲染|解析|接入|适配|优化|整理|编写|部署|训练|绘制|配置|沉淀|支持|处理|匹配|核对|发布|筛选|收拢|填写|上传/;
/** 数据 / 可视化类的库：问法改问「给谁看、数据从哪来、省不省时间」 */
const DATA_TECH = /Chart\.js|ECharts|PapaParse|Pandas|NumPy|Matplotlib|D3|SciPy|SQL|Excel|爬虫|Selenium|scikit-learn|PyTorch|TensorFlow/i;

const BASE: Record<Exclude<GapField, "detail">, { label: string; q: string; ph: string }> = {
  name: {
    label: "没有项目名称",
    q: "这个项目叫什么？",
    ph: "例：校园失物招领",
  },
  result: {
    label: "结果没有数字或使用情况",
    q: "有没有人用过？大概多少人、用了多久，或做成后省了多少时间？",
    ph: "例：12 位同学试用两周，整理时间从 40 分钟缩到 10 分钟",
  },
  role: {
    label: "角色含糊",
    q: "你在项目里具体负责哪一块？是独立完成还是和谁分工？",
    ph: "例：独立完成前后端；或和两位同学分工，我负责数据部分",
  },
  done: {
    label: "做了什么太短或只是名词罗列",
    q: "用户完成任务时，先点哪里、关键的两步是什么？",
    ph: "例：先填物品名称和拾取地点，再按关键词搜索、线下核对认领",
  },
  period: {
    label: "没有时间",
    q: "大约是哪段时间做的？",
    ph: "例：2025 年 3 月 - 6 月",
  },
};

/** 项目上下文的简短指代：优先用已抽到的名称，其次原文里的对象词 */
function topicOf(p: Project): string {
  const nm = p.name.trim();
  if (nm) return `「${nm}」`;
  const m = p.source.match(
    /(?:做了|写了|开发了|搭建了|实现了)(?:一个|一款|个|款)?([\u4e00-\u9fff]{3,12})/
  );
  return m ? m[1] : "";
}

const ORDER: GapField[] = ["name", "result", "role", "done", "period"];

/** 只有一句、没有「先…再…」式步骤词也没有分号分条时，过程仍算过粗 */
const STEP_CUE = /先[^，；]{0,24}再|然后|接着|第[一二三1-3]步|步骤|流程/;

function missingFields(p: Project): GapField[] {
  const out: GapField[] = [];
  if (!p.name.trim()) out.push("name");
  const result = p.cards.result.trim();
  if (!result || (!NUM.test(result) && !USE_CUE.test(result))) out.push("result");
  const role = p.cards.role.trim() || p.role.trim();
  if ((!role || role.length < 5) && !CLEAR_ROLE.test(role)) out.push("role");
  else if (VAGUE_ROLE.test(role)) out.push("role");
  const done = p.cards.done.trim();
  const cjk = (done.match(/[一-龥]/g) ?? []).length;
  if (
    /围绕「.+」完成|从设计到实现|开发工作。?$/.test(done) ||
    cjk < 12 ||
    (/[A-Za-z]/.test(done) && /[、，,]/.test(done) && !ACTION.test(done)) ||
    (!STEP_CUE.test(done) && !done.includes("；") && cjk < 26)
  )
    out.push("done");
  if (!p.period.trim()) out.push("period");
  return out;
}

/** 按这份项目的已检出内容改写问法：点出看到的库 / 名称 / 功能词，再问缺的那块 */
function contextQuestion(p: Project, f: GapField): GapQuestion {
  const base = BASE[f as Exclude<GapField, "detail">];
  const src = p.source + " " + Object.values(p.cards).join(" ");
  const tech = extractTech(p.source || src).slice(0, 2);
  const data = DATA_TECH.test(src);
  const topic = topicOf(p);
  const q: GapQuestion = { field: f, ...base };
  switch (f) {
    case "name":
      if (tech.length)
        q.q = `原文写了用 ${tech.join("、")}，但没看到项目名称。这个${data ? "工具" : "项目"}叫什么？`;
      break;
    case "done":
      if (data && tech.length)
        q.q = `看到用了 ${tech.join("、")}。原始数据从哪来、处理完画成什么给谁看？关键的两三步是什么？`;
      else if (tech.length && topic)
        q.q = `原文写了用 ${tech.join("、")} 做${topic}。用户打开后先做什么、关键的两步是什么？`;
      else if (topic) q.q = `${topic}用起来时，用户先做哪一步、关键的两步是什么？`;
      break;
    case "result":
      if (data && topic)
        q.q = `${topic}做完后有没有给同学或老师用？大概几个人、几组，或者省下多少时间？`;
      else if (topic) q.q = `有没有人用过${topic}？大概多少人，或实际解决过几次？`;
      break;
    case "role":
      if (topic) q.q = `${topic}是你一个人做完，还是和别人分工？你负责哪一块？`;
      break;
    case "period":
      if (topic) q.q = `${topic}大约是哪段时间做的？`;
      break;
  }
  return q;
}

/** 缺什么问什么（最多 5 题，问法引用原文 / 源文件里检出的内容） */
export function questionsFor(p: Project): GapQuestion[] {
  return missingFields(p).map((f) => contextQuestion(p, f));
}

/** 五项都覆盖时，若原文 / 源文件仍露出明确事实缺口，追加 1 个针对性问题 */
export function extraQuestion(p: Project): GapQuestion | null {
  const src =
    p.source + " " + Object.values(p.cards).join(" ") + " " + p.name;
  const cues: Array<[RegExp, RegExp, string, string, string]> = [
    // 提到上传照片/图片，却没写存在哪
    [/上传(?:了)?(?:物品)?照片|上传图片|拍照/, /存|OSS|数据库|后端|服务器|接口|localStorage|本地/i, "上传的照片没有说明存放位置", "原文提到上传照片，这些图片存在哪里？", "例：先存浏览器本地；后期接了学院的简易接口"],
    // 提到接口/后端，却没写数据落在哪
    [/接口|API|后端|云函数/, /数据库|SQL|Mongo|MySQL|存储|持久化/i, "接口背后的存储没有说明", "原文写了接口，背后的数据落在哪里？", "例：学院提供的简易接口，数据存在他们的 MySQL 里"],
    // 提到搜索/匹配，却没写怎么算匹配
    [/搜索|筛选|匹配/, /关键词|模糊|规则|算法|条件/i, "匹配方式没有说明", "提到搜索 / 匹配，是按什么条件对上的？", "例：按关键词加地点做模糊匹配"],
    // 提到图表/报告，却没写给谁用
    [/图表|报告|看板/, /同学|老师|小组|班级|用户|业务/i, "图表给谁用没有说明", "做出来的图表主要给谁看？", "例：实验课 6 个小组都要用，老师也推荐给了下一届"],
  ];
  for (const [hit, covered, label, q, ph] of cues) {
    if (hit.test(src) && !covered.test(src))
      return { field: "detail", label, q, ph };
  }
  return null;
}

/** 全部可补充项（信息较完整时供「仍可再补充」使用，同样按上下文改写） */
export function allQuestions(p: Project): GapQuestion[] {
  return ORDER.map((f) => contextQuestion(p, f));
}

/** 把回答合并进对应卡片 / 角色 / 时间，并视为用户编辑过的内容 */
export function mergeAnswers(p: Project, ans: Partial<Record<GapField, string>>): Project {
  const filled = [...ORDER, "detail" as GapField].filter((f) => (ans[f] ?? "").trim());
  if (!filled.length) return p;
  const append = (cur: string, add: string) =>
    cur.trim() ? cur.replace(/[；;。]\s*$/, "") + "；" + add : add;
  const cards = { ...p.cards };
  let role = p.role;
  let period = p.period;
  let name = p.name;
  for (const f of filled) {
    const v = (ans[f] ?? "").trim();
    if (f === "name") name = name.trim() ? name : v;
    if (f === "result") {
      // 原结果只是套话时直接用用户的回答替换
      const cur = /按预期完成|既定目标|达到预期/.test(cards.result) ? "" : cards.result;
      cards.result = append(cur, v);
    }
    if (f === "done" || f === "detail") cards.done = append(cards.done, v);
    if (f === "role") {
      cards.role = v;
      role = v;
    }
    if (f === "period" && !period.trim()) period = v;
  }
  return {
    ...p,
    name,
    role,
    period,
    cards,
    cardsUserEdited: true,
    // 补全的事实要传导到下游：未被手动编辑过的故事按新卡片重新生成
    story: p.storyUserEdited ? p.story : { problem: "", action: "", result: "" },
  };
}

/** 第 3-5 步顶部一行提示用：「还缺：…」 */
export function gapSummary(ps: Project[]): string {
  return ps
    .filter((p) => p.name.trim() || p.source.trim())
    .map((p) => {
      const l = missingFields(p).map(short);
      return l.length ? `「${p.name || "未命名项目"}」${l.join("、")}` : "";
    })
    .filter(Boolean)
    .join("；");
}

function short(f: GapField): string {
  return f === "name"
    ? "名称"
    : f === "result"
      ? "结果数字"
      : f === "role"
        ? "角色分工"
        : f === "done"
          ? "做了什么"
          : "时间范围";
}
