import type { InterviewQA, Project, ResumeEntry, StorySections } from "../types";
import { ACTION_VERB, cleanResult, cjkLen, extractTech, head, isEchoClause, splitSentences, verbStart } from "./extract";
import { cnSpace, isBanned } from "./spacing";

const PROBLEM_CUE = /痛点|不便|麻烦|低效|效率低|分散|散落|手工|难以|无法|缺少|缺乏|问题|对不上|没法|碰运气/;

const NUM = /\d|[一二两三四五六七八九十百]/;

/** 数字结果小句须带计量（数字或“数量+单位”）；「被老师放进通知推荐给下一届」这类定性结果句也可作结尾结果 */
const NUM_UNIT_TOK =
  /\d+(?:\.\d+)?|[一二两三四五六七八九十百]+(?:多|余)?(?:天|周|月|年|件|人|次|名|组|款|分钟|小时|秒|元|倍|个|页面|接口|数据点)/;
const QUAL_RESULT = /推荐给|通知里|用了起来|被老师|采用|复用于/;

function trim(s: string): string {
  return cnSpace(s.replace(/[。！？；;，,：:]+$/, "").trim());
}

function clauses(s: string): string[] {
  return s
    .split(/[，,]/)
    .map((c) => c.trim())
    .filter((c) => c.length >= 2);
}

/** 把原文长句按逗号重组为 2-4 个短句，不改变信息 */
function toShortSentences(s: string, max = 4): string[] {
  const cs = clauses(s);
  if (cs.length <= 1) return [trim(s) + "。"];
  const per = cs.length > max ? 2 : 1;
  const out: string[] = [];
  for (let i = 0; i < cs.length; i += per) {
    out.push(cs.slice(i, i + per).join("，"));
  }
  return out.slice(0, max).map((x) => trim(x) + "。");
}

function featureItems(p: Project): string[] {
  return p.cards.done
    .split(/[；;]/)
    .map((x) => x.trim())
    .filter((x) => x.length >= 4 && !isBanned(x));
}

function featureLabels(p: Project): string[] {
  return featureItems(p)
    .map((f) => f.match(/^([^：:]{1,6})[：:]/)?.[1])
    .filter((x): x is string => Boolean(x));
}

/** 去掉功能条目开头的「标签：」，只留可当句子用的部分 */
function stripLabel(s: string): string {
  return s.replace(/^[^：:]{1,6}[：:]/, "").trim();
}

function audience(p: Project): string {
  return (p.source.match(/同学|用户|老师|舍友|室友|朋友|客户|组员|全组|实验室/) ?? ["身边人"])[0];
}

function narrativeSentences(p: Project): string[] {
  return splitSentences(p.source).filter(
    (s) =>
      !isBanned(s) &&
      !/^(这是|项目名称|本项目的?名字)/.test(s) &&
      !/^【?招聘/.test(s) &&
      // 短且句内无标点：多半是标题行，不是叙述句
      !(s.length <= 24 && !/[，。；、]/.test(s))
  );
}

function buildProblem(p: Project): string {
  const sents = narrativeSentences(p).filter(
    (s) => PROBLEM_CUE.test(s) && !/我(独立|主要|负责|参与)/.test(s)
  );
  // 优先讲“当时的麻烦 + 谁受影响”的场景句，而不是项目介绍
  const scene =
    sents.find((s) => /之前|以前|过去|每次|常常|老是|散落|手工|抄|对不上|没法|难/.test(s)) ??
    sents[0];
  if (scene) return toShortSentences(scene, 3).join("");
  const obj = audience(p);
  const raw = clauses(stripLabel(featureItems(p)[0] ?? ""))[0] ?? "把这些信息整理和查找到位";
  const first = raw
    .replace(/^(?:我)?(?:做了个|做了|写了个|写了|开发了个|开发了|搭建了|搭建|实现了个|实现了|搞了个|做了个)(?:一个|一款|个|款)(?=[\u4e00-\u9fff])/, "")
    .replace(/^(?:我)?(?:开发|实现|搭建|写)(?:了|过)(?=[\u4e00-\u9fff])/, "")
    .replace(/^(用|把|让)[^，]*，?/, "");
  return cnSpace(
    `「${p.name || "这个项目"}」是给${obj}用的。做之前，${first}这件事主要靠${obj}人工处理、口头互相转告，费时而且容易出错。`
  );
}

const SEQ = ["先", "接着", "再", "最后"];

function buildAction(p: Project): string {
  const sents = narrativeSentences(p);
  const lead = sents.find((s) => /^我(独立|主要|和|们|自己)?/.test(s) && ACTION_VERB.test(s));
  const why = sents.find((s) => /^(为了|以免|考虑到|因为)/.test(s));

  const feats = featureItems(p);
  const steps: string[] = [];
  const leadText = lead ? trim(lead) : "";
  feats.slice(0, 4).forEach((f) => {
    if (leadText) {
      const label = f.match(/^([^：:]{1,6})[：:]/)?.[1] ?? "";
      const core = stripLabel(f).slice(0, 4);
      if ((label && leadText.includes(label)) || (core && leadText.includes(core))) return;
    }
    const m = f.match(/^([^：:]{1,6})[：:](.+)$/);
    const body = m
      ? `做${m[1]}：${clauses(m[2]).slice(0, 2).join("，")}`
      : clauses(f).slice(0, 2).join("，");
    if (!body) return;
    const b = trim(body);
    const seq = steps.length === 0 ? "先" : SEQ[Math.min(steps.length, SEQ.length - 1)];
    steps.push((/^[先接着再最后]/.test(b) ? "" : seq) + b);
  });

  const parts: string[] = [];
  if (lead) parts.push(trim(lead));
  else if (p.cards.role.trim()) parts.push(cnSpace("我" + trim(p.cards.role.replace(/^我/, ""))));
  // 步骤按时间顺序两两并入一句，避免变成无衔接的功能罗列
  for (let i = 0; i < steps.length && parts.length < 3; i += 2) {
    parts.push(steps.slice(i, i + 2).join("；"));
  }
  if (why && parts.length < 4 && !steps.some((s) => s.includes(trim(why).slice(0, 8)))) {
    parts.push(trim(why));
  }
  if (!parts.length) {
    parts.push(cnSpace(`我参与了「${p.name || "这个项目"}」的开发，${clauses(lead ?? "按分工完成各自模块")[0]}。`));
  }
  return parts.map((x) => cnSpace(x) + "。").join("");
}

const RESULT_CUE_STRONG =
  /找回了|找回|缩短到|缩短至|减少了|提升了|提高了|降低了|覆盖了|访问|推荐|节省了|用了起来|推广|试用/;

/** 数字结果池：用户在拆解补充过的、带数字且原文没有的结果句优先，再取原文数字句 */
function numsPool(p: Project): string[] {
  const supp = p.cardsUserEdited
    ? splitSentences(p.cards.result).filter(
        (s) => NUM.test(s) && !isBanned(s) && !p.source.includes(s.slice(0, 8))
      )
    : [];
  return [...supp, ...numberClauses(p.source)];
}

function numberClauses(text: string): string[] {
  for (const s of splitSentences(text)) {
    if (isBanned(s) || !RESULT_CUE_STRONG.test(s) || /问题|痛点/.test(s)) continue;
    const cs = clauses(s.replace(/^(?:效果|结果|成果)[：:]/, ""))
      .map((c) => c.replace(/^(?:效果|结果|成果)[：:]/, ""))
      .filter((c) => NUM_UNIT_TOK.test(c) || QUAL_RESULT.test(c));
    if (cs.length) return cs;
  }
  return [];
}

function buildResult(p: Project): string {
  const parts = splitSentences(p.cards.result).filter((s) => !isBanned(s));
  const sents: string[] = [];
  for (const s of parts) {
    for (const x of toShortSentences(s, 3)) {
      sents.push(x);
      if (sents.length >= 3) break;
    }
    if (sents.length >= 3) break;
  }
  // 有数字的句子排在最前，先给可感知的变化
  sents.sort((a, b) => (NUM.test(b) ? 1 : 0) - (NUM.test(a) ? 1 : 0));
  if (sents.length) return sents.join("");
  const obj = audience(p);
  const first = clauses(stripLabel(featureItems(p)[0] ?? ""))[0] ?? "用上核心功能";
  return cnSpace(`「${p.name || "这个项目"}」上线后，${first}，${obj}不用再靠人工记、口头传。`);
}

/** 用卡片内容生成「问题-行动-结果」故事。卡片以用户编辑后的版本为准。 */
export function generateStory(project: Project): StorySections {
  return {
    problem: buildProblem(project),
    action: buildAction(project),
    result: buildResult(project),
  };
}

function verbFromRole(role: string): string {
  if (/独立/.test(role)) return "独立完成";
  if (/主导|牵头/.test(role)) return "主导";
  if (/负责/.test(role)) return "负责";
  if (/参与|协作|配合/.test(role)) return "参与完成";
  return "完成";
}

/** JD 关键词 → 项目原文里对应的做法句（只取原文有的内容，不编造） */
const JD_THEMES: Array<{ jd: RegExp; src: RegExp }> = [
  { jd: /清洗|缺失值|异常值|数据质量/, src: /缺失值|清洗|异常值/ },
  { jd: /移动端|手机|响应式/, src: /移动端|手机/ },
  { jd: /接口|联调|HTTP|后端/, src: /接口|联调|持久化|localStorage/ },
  { jd: /可视化|图表|数据/, src: /图表|可视化|折线|柱状/ },
  { jd: /组件|复用|规范/, src: /组件|模板|复用|配置/ },
  { jd: /设计稿|还原|UI|界面/, src: /界面|交互|设计/ },
];

type Lens = "fe" | "data";

/** 岗位视角：JD 更偏数据还是更偏界面开发，决定条目和面试题的取材方向 */
export function detectLens(jdText: string): Lens {
  const data = (jdText.match(/清洗|缺失值|异常值|口径|统计|分析|报表|可视化|数据/g) ?? []).length;
  const fe = (jdText.match(/前端|界面|组件|设计稿|还原|移动端|接口|联调|React|Vue|HTML|CSS/gi) ?? []).length;
  return data > fe ? "data" : "fe";
}

/** 简历条目：动词开头 + 方法或技术 + 结果，每条汉字数 ≤ 35，结果不重复；取材随岗位视角变化 */
export function generateResume(project: Project, jdText: string): ResumeEntry {
  const name = project.name || "未命名项目";
  const stack = project.cards.stack ? project.cards.stack.split("、") : [];
  const jdTechs = extractTech(jdText);
  const hit = stack.filter((t) =>
    jdTechs.some((j) => j.toLowerCase().includes(t.toLowerCase()))
  );
  const stackShort = (hit.length ? hit : stack).slice(0, name.length > 8 ? 1 : 2).join("、");
  const verb = verbFromRole(project.cards.role + project.role);
  const labels = featureLabels(project);
  const feats = featureItems(project);
  const sents = narrativeSentences(project);

  const nums = numsPool(project).map(cleanResult);
  let ni = 0;
  const nextNum = (): string => {
    if (ni >= nums.length) return "";
    const first = nums[ni++];
    const second = nums[ni];
    if (second && cjkLen(first) + cjkLen(second) <= 16) {
      ni++;
      return first + "、" + second;
    }
    return first;
  };

  const bullets: string[] = [];
  const push = (s: string) => {
    // 丢掉开头复述导入短句（我做了个X / 用X写的）的小句
    const cl = s.split(/[，,]/);
    let ei = 0;
    while (ei < cl.length - 1 && isEchoClause(cl[ei], name)) ei++;
    let t = cnSpace(cl.slice(ei).join("，").replace(/。?$/, "。"));
    while (cjkLen(t) > 35) {
      const i = t.lastIndexOf("，");
      if (i < 6) break;
      t = cnSpace(t.slice(0, i)) + "。";
    }
    if (!t.trim() || isBanned(t) || cjkLen(t) > 35) return;
    if (bullets.some((b) => b.slice(0, 12) === t.slice(0, 12))) return;
    bullets.push(t);
  };

  // JD 对接的方法句（取自项目原文）+ 一个不重复的数字结果
  const themeBullet = (
    theme: { jd: RegExp; src: RegExp },
    opt?: { cap?: number; withNum?: boolean }
  ) => {
    if (bullets.length >= 3 || !theme.jd.test(jdText)) return;
    const srcSent = sents.find(
      (s) =>
        theme.src.test(s) &&
        ACTION_VERB.test(s) &&
        !RESULT_CUE_STRONG.test(s) &&
        !/(之前|以前|过去|每次|常常|手工|散落|没法|对不上)/.test(s)
    );
    if (!srcSent) return;
    const cs = clauses(srcSent);
    const withVerb = cs.findIndex((c) => theme.src.test(c) && ACTION_VERB.test(c));
    const start = Math.max(0, withVerb >= 0 ? withVerb : cs.findIndex((c) => theme.src.test(c)));
    const method = head(cs.slice(start).map(verbStart), opt?.cap ?? 20);
    if (!method || bullets.some((b) => b.startsWith(method.slice(0, 12)))) return;
    const num = opt?.withNum === false ? "" : nextNum();
    push(`${method}${num ? "，" + num : ""}`);
  };

  const srcText = project.source;
  if (detectLens(jdText) === "data") {
    // 数据岗视角：讲信息怎么被收拢、清洗、筛选、统计，不写技术栈综述条目
    const scatter = srcText.match(/散落在([^的]{2,24})的/)?.[1];
    const fields = sents.map((s) => s.match(/(?:填写|录入)([^，；]+)/)?.[1]).find(Boolean);
    if (scatter && fields) {
      const places = scatter
        .split(/[、和]/)
        .filter((x) => x.length >= 2)
        .slice(0, 2)
        .join("、");
      const home = (srcText.match(/平台|网站|网页|小程序/) ?? ["一处"])[0];
      push(`把散落在${places}的信息收拢到同一个${home}：${fields}`);
    }
    for (const theme of [JD_THEMES[0], JD_THEMES[4], JD_THEMES[3]]) themeBullet(theme);
    if (bullets.length < 3) {
      const dims = srcText.match(/按([^，；]+?)筛选/)?.[1];
      if (dims) {
        const fuzzy = /模糊匹配/.test(srcText) ? "，还支持模糊匹配" : "";
        const num = nextNum();
        push(`支持按${dims}筛选${fuzzy}${num ? "，" + num : ""}`);
      }
    }
    if (bullets.length < 3) {
      const check = sents.find((s) => /核对|确认/.test(s));
      if (check) {
        const label = check.match(/^([^：:]{1,6})[：:]/)?.[1] ?? "结果";
        const way = /线下/.test(check)
          ? "线下核对"
          : /人工|管理|同学/.test(check)
            ? "人工核对"
            : "逐条核对";
        const num = nextNum();
        push(`完成${label}的${way}${num ? "，" + num : ""}`);
      }
    }
  } else {
    // 1. 角色 + 技术栈 + 覆盖面（没有明确功能标签时不硬造「负责××开发」的空条目）
    const scope = trim(
      project.cards.role.replace(/^(?:我|我们)?(?:独立)?(?:设计并)?(?:开发|完成|负责|主导|牵头|参与|协作|配合)/, "")
    );
    const what =
      labels.length >= 2
        ? `打通${labels.slice(0, 3).join("、")}流程`
        : labels.length === 1
          ? `打通${labels[0]}流程`
          : scope || "核心功能的开发";
    if (labels.length >= 1 || !sents.length) {
      push(`${verb}「${name}」${stackShort ? `（${stackShort}）` : ""}，${what}`);
    }
    // 2/3. 对接 JD 的做法句 + 各配一个不重复的数字结果；模板类条目在前端岗讲操作路径，不带数据岗同款结果句
    JD_THEMES.forEach((theme, i) =>
      themeBullet(theme, i === 4 ? { cap: 24, withNum: false } : undefined)
    );
  }

  // 兜底：不足三条时用剩余功能点 + 剩余结果补齐
  for (const f of feats) {
    if (bullets.length >= 3) break;
    let line = head(clauses(stripLabel(f)).map(verbStart), 30);
    if (line && !/^(先用|先|再|接着|然后|用|把|让|搭建|开发|实现|接入|渲染|解析|适配|处理|支持|配置|做|完成|独立|负责|打通|设计)/.test(line)) {
      line = "支持" + line.replace(/可以/g, "");
    }
    const num = nextNum();
    if (line) push(`${line}${num ? "，" + num : ""}`);
  }

  return { projectId: project.id, bullets: bullets.slice(0, 3) };
}

interface HookVariant {
  q: string;
  points: string[];
}
interface Hook extends HookVariant {
  re: RegExp;
  /** JD 侧的对应要求：命中说明这题是当前岗位+该项目共同问出来的 */
  jdRe?: RegExp;
  /** 限定岗位视角：不设则两个岗位都可能出（题干措辞仍可变体） */
  lens?: Lens[];
  /** 前端岗问法，不设则用默认问法 */
  fe?: HookVariant;
  /** 数据岗问法，不设则用默认问法 */
  data?: HookVariant;
}

const HOOKS: Hook[] = [
  {
    re: /模糊匹配|模糊搜索/,
    jdRe: /搜索|筛选|匹配|查询/,
    q: "你按关键词和地点做筛选匹配，匹配规则是怎么定的？",
    points: [
      "说清哪些字段参与匹配、用什么规则（包含、分词），为什么够用",
      "地点、名称是自由文本，写法不一：你怎么归一，又靠什么核对补漏",
      "继续做的话：同义词、拼音、映射表，各自的代价",
    ],
    fe: {
      q: "搜索和筛选在界面上是怎么实现的？从输入到出结果发生了什么？",
      points: [
        "说清匹配规则写在哪一层：组件状态、工具函数还是数据处理",
        "从输入到列表更新的链路：什么时候触发筛选、结果怎么渲染",
        "如果重来：匹配逻辑和界面状态你会怎么分开放",
      ],
    },
  },
  {
    re: /散落|收拢|填写|录入/,
    jdRe: /清洗|整理|口径|核对|数据质量/,
    lens: ["data"],
    q: "散在各处的信息要收拢成一条条可核对的记录，字段是怎么设计的？",
    points: [
      "讲一条记录的必备信息：名称、地点、时间、照片，缺了哪个会怎样",
      "重复上报、描述含糊的记录怎么处理：合并、标记还是退回补充",
      "录入的摩擦怎么降：字段太多没人填、太少没法核对，你的取舍",
    ],
  },
  {
    re: /认领|确认流程/,
    jdRe: /交互|流程|页面/,
    lens: ["fe"],
    q: "认领确认这条流程的页面是怎么设计的？怎么防止信息被填错、被乱用？",
    points: [
      "讲流程里的关键校验：细节描述比对、时间地点交叉确认",
      "说一个流程被绕过的真实情况，你在界面上补的口子",
      "信任与便利的平衡：为什么不做登录实名，成本在哪",
    ],
  },
  {
    re: /上传|照片|图片/,
    jdRe: /存储|上传|图片/,
    q: "照片上传这条链路你是怎么实现的？压缩和存储放在哪一层？",
    points: [
      "画出链路：选择文件 → 本地压缩 → 存储/提交，说清每步为什么",
      "讲一个实际约束：大小限制、格式兼容或弱网失败，你怎么兜底",
      "纯前端方案要主动说明数据放在哪里、会不会丢",
    ],
    data: {
      q: "一条带照片的信息，没有后台校验时你怎么保证它可信、可统计？",
      points: [
        "必填与格式校验：名称、地点、时间缺项的记录怎么拦下",
        "照片和描述怎么对得上：核对环节你让管理同学看哪些点",
        "数据质量：重复上报、无效记录怎么标记或合并后再统计",
      ],
    },
  },
  {
    re: /localStorage|本地存储|本地持久化/,
    jdRe: /存储|数据|持久化/,
    lens: ["fe"],
    q: "数据先放在浏览器本地存储，你预见到哪些坑？后来怎么迁移的？",
    points: [
      "容量上限、清缓存即丢、换设备不同步——至少讲两个并给出应对",
      "迁移到接口时旧数据怎么处理：导出、引导重新录入还是双写",
      "主动对比「先本地后接口」的取舍：验证期省了什么成本",
    ],
  },
  {
    re: /接口|联调|REST|HTTP/,
    jdRe: /接口|联调|后端|HTTP/i,
    lens: ["fe"],
    q: "和外部接口联调时，数据格式是谁定的？出过分歧或字段对不上吗？",
    points: [
      "讲清你负责的边界：请求参数、错误码、空数据的表现",
      "举一个字段不一致或时序问题的现场案例和你的修法",
      "提到你如何自测：mock 数据、抓包对照文档",
    ],
  },
  {
    re: /移动端|手机/,
    jdRe: /移动端|手机|响应式/,
    lens: ["fe"],
    q: "「移动端适配」你具体做了哪些事？桌面和手机最大的差异在哪？",
    points: [
      "落到细节：断点策略、触控目标尺寸、图片压缩、键盘遮挡",
      "说一个手机上才发现的问题，以及你是怎么测出来的",
      "如果重来：移动优先还是桌面优先，给出你的理由",
    ],
  },
  {
    re: /渲染|交互|控件/,
    jdRe: /界面|交互|组件|还原/,
    lens: ["fe"],
    q: "界面里的交互（筛选、切换这类）是组件库配置出来的，还是你自己实现的？哪块最费时间？",
    points: [
      "说清实现层次：库的默认行为、你的配置、你写的代码各占哪块",
      "举一个交互细节的取舍：联动刷新、防抖、状态同步",
      "控件多了以后怎么组织：拆分组件还是集中管理状态，给出理由",
    ],
  },
  {
    re: /CSV|缺失值|单位/,
    jdRe: /清洗|缺失值|异常值|口径|数据/,
    q: "导入的数据有缺失值、单位不统一，你在哪一层、用什么规则处理？",
    points: [
      "给出具体规则：空行跳过、插值还是留空、单位换算表放哪",
      "讲一次数据「看起来对但画出来不对」的排查过程",
      "说明你怎么向使用者暴露处理结果：提示、日志还是默认忽略",
    ],
    fe: {
      q: "解析同学导出的文件时，前端做了哪些容错？出过什么意外？",
      points: [
        "讲解析层：编码、空行、超大文件怎么兜底",
        "举一个真实翻车：列错位、多余表头，你怎么修的",
        "容错之后的提示：报错文案怎么让非技术同学看懂",
      ],
    },
  },
  {
    re: /折线图|柱状图|图表|Chart|ECharts|可视化/,
    jdRe: /可视化|图表|报表/,
    q: "图表的筛选和交互是怎么实现的？数据点变多时性能怎么办？",
    points: [
      "说清实现层：图表库配置、事件回调还是自己画的",
      "举一个交互细节：切换通道、tooltip、图例开关的处理",
      "数据量假设：几百上千点时你会降采样还是虚拟渲染",
    ],
    data: {
      q: "把数据画成图时，你怎么决定展示什么、略去什么？",
      points: [
        "讲选型：折线看趋势、柱状比大小，分别对应哪类实验数据",
        "一张图叠几条曲线、坐标轴和图例怎么取舍",
        "说一个会被误读的画法：截断坐标轴、单位混用，你怎么防",
      ],
    },
  },
  {
    re: /模板|一键/,
    jdRe: /模板|复用|套|界面/,
    q: "「一键套用」的模板是怎么抽象出来的？换一类数据还通用吗？",
    points: [
      "讲模板里固定什么、暴露什么参数，为什么这样切",
      "举一个套模板失败的例子：列名不同、通道数变化",
      "下一步泛化方案：配置项、字段映射还是让用户自定义",
    ],
    fe: {
      q: "「一键套用模板」在界面上是怎么呈现的？哪些配置暴露给同学？",
      points: [
        "讲操作路径：从导入数据到出图，同学要点几步",
        "哪些默认、哪些留给同学改：配置暴露的边界",
        "套用失败时的反馈：怎么提示是数据问题还是模板问题",
      ],
    },
  },
];

/** 面试题：必须由这份 JD 和该项目共同问出来，禁止通用题；同一题在两个岗位的问法不复用 */
export function generateInterview(project: Project, jdText: string): InterviewQA[] {
  const name = project.name || "这个项目";
  const stack = project.cards.stack ? project.cards.stack.split("、") : [];
  const corpus = project.source + "；" + project.cards.done;
  const nums = numsPool(project);
  const solo = /独立|一个人/.test(project.cards.role + project.role);
  const lens = detectLens(jdText);

  const out: InterviewQA[] = [];

  // 开场题绑定「本岗位 JD」里对讲清项目的要求和项目本身的数字
  const jdIntro =
    (lens === "fe"
      ? jdText.match(/讲清楚?自己在项目中的?角色和?产出|完整的?个人项目|能讲清/)?.[0]
      : jdText.match(/把一次分析从数据到结论讲明白|能把[^。]{0,14}讲明白|把分析结论讲给非技术同学/)?.[0]) ??
    jdText.match(/讲清楚?自己在项目中的?角色和?产出|完整的?个人项目|能讲清/)?.[0];
  out.push({
    projectId: project.id,
    question: cnSpace(
      lens === "data"
        ? jdIntro
          ? `岗位写了「${jdIntro}」——用两分钟讲「${name}」：信息从哪来、你怎么整理、数字结论是什么？`
          : `用两分钟讲「${name}」：${audience(project)}的这些信息原来从哪来，你动了哪些手，最后数字是多少？`
        : jdIntro
          ? `岗位写了「${jdIntro}」——用两分钟讲「${name}」：谁在用、你做了什么、结果数字是什么？`
          : `用两分钟讲「${name}」：${audience(project)}为什么需要你，你动了哪些手，最后数字是多少？`
    ),
    points: [
      lens === "data"
        ? "按「信息来源 → 你怎么收拢和处理 → 数字结论」各说一句，别按时间流水账"
        : "按「界面和流程 → 你的动作 → 数字结果」各说一句，别按时间流水账",
      project.cards.done
        ? (() => {
            const first = featureItems(project)[0] ?? project.cards.done;
            const m = first.match(/^([^：:]{1,6})[：:](.+)$/);
            return m
              ? `动作直接引用功能点：${m[1]}——${trim(clauses(m[2])[0])}`
              : `动作直接引用功能点：${trim(clauses(first)[0])}`;
          })()
        : "动作部分先说清最核心的一个功能",
      nums.length
        ? `结果落在数字上：${trim(nums.slice(0, 2).join("，"))}，口径要能答上来`
        : "没有数字就讲谁在用、用在哪、用了多久",
    ],
  });

  // 主题题：项目里有实现、当前 JD 也考这个方向的优先问，按岗位选问法
  const scored = HOOKS.filter((h) => !h.lens || h.lens.includes(lens)).map((h) => {
    const inProject = h.re.test(corpus);
    const inJd = h.jdRe ? h.jdRe.test(jdText) : h.re.test(jdText);
    return { h, score: (inProject ? 1 : 0) + (inProject && inJd ? 2 : 0) };
  }).filter((x) => x.score > 0);
  scored.sort((a, b) => b.score - a.score);
  for (const { h } of scored.slice(0, 4)) {
    const v = lens === "fe" ? (h.fe ?? h) : (h.data ?? h);
    out.push({ projectId: project.id, question: v.q, points: v.points });
  }

  // 数据岗常见要求：把结论讲给非技术的人，绑定项目里的推广/试用事实
  if (/讲给非技术|非技术同学|业务方|讲明白/.test(jdText) && /推荐给|通知|试用|访问|用了起来/.test(corpus)) {
    const spreadSent = splitSentences(project.source).find((s) => /推荐给|通知|试用|用了起来/.test(s));
    const spread = spreadSent
      ? cleanResult(
          clauses(spreadSent.replace(/^效果[：:]/, "")).find(
            (c) => /推荐给|通知|用了起来|试用/.test(c)
          ) ?? ""
        )
      : "";
    if (spread) {
      // 「卡在哪一步」按项目自己的词汇取材，禁止跨项目串题
      const stuck = /CSV|导入|导出/.test(corpus)
        ? "导入格式、列名、单位没对上"
        : /照片|上传/.test(corpus)
          ? "拍照上传、拾取地点和时间的填法"
          : /表单|填写|录入/.test(corpus)
            ? "必填项和可选项怎么分"
            : "第一步找不到入口";
      out.push({
        projectId: project.id,
        question: cnSpace(
          `岗位要「把结论讲给非技术同学」——「${name}」${spread}，他们第一次上手最容易卡在哪一步？`
        ),
        points: [
          "复述一次真实的讲解场景：对方是谁、你用了哪张图或哪个数字",
          `引用推广事实：${spread}，说明反馈渠道是什么`,
          `被卡住的步骤具体化：${stuck}——你后来怎么在使用流程里提示的`,
        ],
      });
    }
  }

  if (nums.length && !out.some((x) => x.question.includes("口径"))) {
    const n0 = trim(cleanResult(nums[0]));
    out.push(
      lens === "data"
        ? {
            projectId: project.id,
            question: cnSpace(`「${n0}」——这个数是怎么统计出来的，口径是什么？`),
            points: [
              "说清采集方式：访问记录、登记表还是口头确认，重复上报怎么排除",
              "主动交代样本局限：范围小、周期短，这反而加分",
              "把数字归因到具体环节：哪一步的改进带来了变化，你怎么确认的",
            ],
          }
        : {
            projectId: project.id,
            question: cnSpace(`「${n0}」这个数字你是怎么拿到的？开发时留了统计或反馈入口吗？`),
            points: [
              "说清数据来源：浏览器统计、后台记录还是问出来的",
              "把数字归因到界面和流程上的具体改动：哪个功能带来了变化",
              "样本小、周期短就主动说，别现场加码",
            ],
          }
    );
  }

  const jdTechs = extractTech(jdText);
  const jdHit = stack.find((t) =>
    jdTechs.some((j) => j.toLowerCase().includes(t.toLowerCase()))
  );
  if (jdHit) {
    const jdExtra = jdTechs.find(
      (j) => j !== jdHit && !stack.includes(j) && /移动端|可视化|小程序|Node/.test(j)
    );
    out.push({
      projectId: project.id,
      question: cnSpace(
        `岗位需要熟悉${jdHit}${jdExtra ? "，还提到" + jdExtra : ""}，你在「${name}」里用它做过什么具体决定？`
      ),
      points: [
        `找一个与${jdHit}相关的实现细节：哪段逻辑因为换方案改过`,
        jdExtra
          ? `对于${jdExtra}：项目里有没有沾边的实践，没有就诚实说，并给出你的学习路径`
          : `讲清${jdHit}在你项目里的边界：哪些是框架做的，哪些是你做的`,
        "把经验迁移到岗位场景：对方业务里你会先接哪块",
      ],
    });
  }

  if (solo) {
    out.push(
      lens === "data"
        ? {
            projectId: project.id,
            question: cnSpace(
              `「${name}」从收集、核对到发布全是你一个人，数据的准确性怎么保证？怎么给自己验收？`
            ),
            points: [
              "讲倒排：先跑通「录入 → 核对 → 统计」主流程，再补细节",
              "验收靠对账：每个数字有记录可查，还是凭印象",
              "一个人最容易失控的是范围，说一个你主动砍掉的功能",
            ],
          }
        : {
            projectId: project.id,
            question: cnSpace(
              `「${name}」从设计到上线都是你一个人，界面和交互这些细节你怎么自测、怎么排期？`
            ),
            points: [
              "讲倒排：先跑通主流程再抠细节，举例哪个功能被你主动砍过",
              "自测手段具体化：真机看断点、边界输入、找同学试用",
              "一个人最容易失控的是范围，说一个你控制范围的实例",
            ],
          }
    );
  }

  if (out.length < 5) {
    const anchor = stack[0] ? `「${name}」里和 ${stack[0]} 有关的那块实现` : `「${name}」的实现`;
    out.push({
      projectId: project.id,
      question: cnSpace(`现在回看${anchor}，你最不满意哪里？当时为什么那么写？`),
      points: [
        stack[1]
          ? `具体到模块：${stack.slice(0, 2).join("、")} 相关的代码当时只求能用，说出现在会怎么重构`
          : "选一处具体代码讲，不要回答「都还行」",
        "说清当时的约束（工期、认知），现在改的方案和代价",
        "考察的是复盘习惯，讲细节而非态度",
      ],
    });
  }

  return out
    .slice(0, 8)
    .map((o) => ({
      ...o,
      question: cnSpace(o.question),
      points: o.points.map((p) => cnSpace(p)),
    }));
}
