import type { Project } from "../types";
import { detectLens, generateResume } from "./generate";
import { ACTION_VERB, cjkLen, CLEAR_ROLE, isEchoClause, splitSentences } from "./extract";
import { cnSpace, isBanned } from "./spacing";
import type { Profile } from "./resume";

const NUM = /\d|[一二两三四五六七八九十百]/;

function toSent(s: string): string {
  const t = cnSpace(s.trim().replace(/^[，。、；]+/, "").replace(/[；;]+$/, ""));
  return /[。！？]$/.test(t) ? t : t + "。";
}

const FE_REQ = /前端|界面|组件|设计稿|移动端|接口/;
const DATA_REQ = /清洗|整理|口径|缺失值|可视化|图表|模板|结论|数据/;

/** 当前岗位下有条目的项目，按证据强度排序：条目数、数字、与岗位关键词的对口程度 */
function evidence(ps: Project[], jd: string) {
  const re = detectLens(jd) === "fe" ? FE_REQ : DATA_REQ;
  return ps
    .filter((p) => p.name.trim() || p.source.trim())
    .map((p) => {
      const entry = generateResume(p, jd);
      const hasNum = entry.bullets.some((b) => NUM.test(b));
      const rel = entry.bullets.filter((b) => re.test(b)).length;
      return {
        p,
        entry,
        score: entry.bullets.length + (hasNum ? 1.5 : 0) + rel * 0.8,
      };
    })
    .filter((x) => x.entry.bullets.length > 0)
    .sort((a, b) => b.score - a.score);
}

/** 挑一条能当正文的条目：优先带数字，其次足够具体；去掉复述原话的开头 */
function pickBullet(bullets: string[], topic: string): string {
  const decent = bullets.filter((b) => cjkLen(b) >= 5 || NUM.test(b));
  const picked = decent.find((b) => NUM.test(b)) ?? decent[0] ?? "";
  if (!picked || !topic) return picked;
  const cl = picked.split(/[，,]/);
  let i = 0;
  while (i < cl.length - 1 && isEchoClause(cl[i].trim(), topic)) i++;
  const out = cl.slice(i).join("，").replace(/^[，,、；;。\s]+/, "");
  return cjkLen(out) >= 4 ? out : picked;
}

/** 口语化步骤动词：不在这张表里的动作词也常出现在学生的项目步骤里 */
const STEP_VERB =
  /拍照|上传|填写|录入|登记|筛选|匹配|认领|核对|发布|分类|归档|搜索|导入|导出|清洗|标注|打包|贴到|发给/;

/** 「做了什么」卡片里真正讲做法的步骤句；回声句和数字结果句不算 */
function pickStep(p: Project): string {
  for (const raw of (p.cards.done || "").split(/[；;]/)) {
    const s = raw.trim().replace(/[。！？]+$/, "");
    if (cjkLen(s) < 6 || NUM.test(s)) continue;
    if (!(ACTION_VERB.test(s) || STEP_VERB.test(s) || /^(?:先|接着|然后)/.test(s))) continue;
    if (isEchoClause(s, p.name.trim())) continue;
    return s;
  }
  return "";
}

/** 两句是否讲同一件事：任一侧的小句（去「了/过」）出现在另一侧全文里就算重合 */
function shareFact(a: string, b: string): boolean {
  const norm = (s: string) => s.replace(/[了过]/g, "");
  const parts = (s: string) =>
    s
      .split(/[，,]/)
      .map((c) => norm(c).trim())
      .filter((c) => c.length >= 4);
  return (
    parts(a).some((c) => norm(b).includes(c)) ||
    parts(b).some((c) => norm(a).includes(c))
  );
}

/** 从 JD 里摘一条和岗位视角对应的要求原话 */
function jdRequire(jd: string, lens: "fe" | "data"): string {
  const re = lens === "fe" ? FE_REQ : DATA_REQ;
  for (const s of splitSentences(jd)) {
    // 跳过标题行和福利/加分描述，只取职责或要求本体
    if (/【|招聘|远程|到岗|加分|优先/.test(s) || /^某/.test(s)) continue;
    if (!re.test(s)) continue;
    const c = s.replace(/^[【\[（(].{0,14}[】\]）)]/, "").replace(/^\d+[.、)]\s*/, "");
    if (cjkLen(c) >= 5) return c.slice(0, 36);
  }
  return "";
}

/** 只讲有分工信息的角色，空话和套话不算；「独立开发」这类短而明确的说法保留 */
function roleFact(p: Project): string {
  const r = (p.cards.role || p.role).trim();
  if (!r || isBanned(r)) return "";
  if (r.length < 5 && !CLEAR_ROLE.test(r)) return "";
  if (/^(?:我?(?:独立)?参与了?「.+」(?:的)?(?:开发|设计|制作)(?:工作)?|(?:开发|负责|参与|制作|设计|代码|编程)(?:人员|员|者)?)$/.test(r))
    return "";
  return r.replace(/[。；;]+$/, "");
}

/** 「独立开发者 / 独立开发」这类说法不能直接接「我」，改成完整口语句 */
function roleClause(r: string, mode: "pitch" | "letter"): string {
  if (!r) return "";
  const solo = /^独立(?:开发|完成|设计|负责|承担)$/.test(r);
  const title = /开发者|设计师|人员|工程师|员$|者$/.test(r) || solo;
  if (mode === "pitch") {
    if (/^我/.test(r)) return r.slice(1);
    if (title && /独立/.test(r)) return "全程一个人做完";
    return r;
  }
  if (/^我/.test(r)) return r;
  if (title && /独立/.test(r)) return "这个项目是我一个人独立完成的";
  if (title) return `我是${r}`;
  return "我" + r;
}

/** 三段求职信：为何投这个岗 / 用哪个项目证明 / 结尾。只用已生成的条目和卡片事实 */
export function coverLetter(
  projects: Project[],
  jdText: string,
  jdLabel: string,
  profile: Profile
): string[] {
  const lens = detectLens(jdText);
  const ev = evidence(projects, jdText);
  const name = profile.name.trim();
  const school = profile.school.trim();
  const major = profile.major.trim();

  // 第 1 段：为何投这个岗（没填的个人信息不编造）
  const who = name
    ? `我是${school || major ? [school, major].filter(Boolean).join("·") + "的" : ""}${name}。`
    : "";
  const req = jdRequire(jdText, lens);
  const p1 = cnSpace(
    `您好！我想应聘「${jdLabel}」。${who}${req ? `岗位要求里写着「${req}」，这正是我在项目里动手做过的事。` : `这个岗位的方向和我做过的项目对得上。`}`
  );

  // 第 2 段：用哪一个项目证明（角色 + 关键步骤 + 带真实数字的条目；过短的原话不当正文）
  let p2: string;
  if (ev.length) {
    const { p, entry } = ev[0];
    const role = roleClause(roleFact(p), "letter");
    const period = p.period.trim().replace(/[（(][^）)]*[）)]/g, "").trim();
    const bullet = pickBullet(entry.bullets, p.name.trim());
    const step = pickStep(p);
    const lines = [
      `最能说明这一点的是「${p.name || "这个项目"}」${period ? `（${period}）` : ""}。`,
      role ? toSent(role) : "",
      step && (!bullet || !shareFact(step, bullet)) ? toSent(step) : "",
      bullet ? toSent(bullet) : "",
    ].filter(Boolean);
    p2 = cnSpace(lines.join(""));
  } else {
    // 没有岗位命中条目时退回卡片事实，不编造结果数字；太短的原话不引用
    const p = projects.find((x) => x.name.trim() || x.source.trim());
    const raw = p ? p.cards.done.trim() || p.cards.result.trim() : "";
    const fact = (raw.split(/[；;]/)[0] ?? "").replace(/[。；;]+$/, "");
    const usable =
      fact && !isEchoClause(fact, p?.name.trim() ?? "") && (NUM.test(fact) || cjkLen(fact) >= 8);
    p2 = cnSpace(
      p && usable
        ? `我最想介绍的是「${p.name || "这个项目"}」：${fact}。`
        : "我还没有能对口这个岗位的项目经历，但愿意从基础的工作做起。"
    );
  }

  // 第 3 段：简短结尾
  const p3 = cnSpace(
    `如果方便，很期待能当面向您讲讲这个项目：需求是怎么来的、每一步是怎么做的，这些我都说得清楚。谢谢您读到这里。`
  );
  return [p1, p2, p3];
}

/** 数字标记：阿拉伯数字，或带单位的中文数（两周、60 多名…） */
const numTokens = (s: string): string[] =>
  s.match(/\d+(?:\.\d+)?|[一二两三四五六七八九十]+(?=[年月日周个组名次件天小时分钟秒])/g) ?? [];

/** 结果卡里带新数字的小句：介绍讲过的数字不再重复，无数字的尾巴不单独补 */
function extraResult(p: Project, said: string): string {
  const saidNums = new Set(numTokens(said));
  for (const raw of (p.cards.result || "").split(/[；;]/)) {
    const s = raw.trim().replace(/[。！？]+$/, "");
    if (!s || !NUM.test(s) || isEchoClause(s, p.name.trim())) continue;
    const keep = s
      .split(/[，,]/)
      .map((c) => c.trim())
      .filter((c) => {
        const ts = numTokens(c);
        return ts.length > 0 && ts.every((t) => !saidNums.has(t));
      });
    if (keep.length) return keep.join("，");
  }
  return "";
}

/** 约 60 秒口播稿：姓名（若填）+ 意向岗位 + 1-2 个项目的角色和结果，随岗位切换 */
export function pitchText(
  projects: Project[],
  jdText: string,
  jdLabel: string,
  profile: Profile
): string {
  const ev = evidence(projects, jdText).slice(0, 2);
  const name = profile.name.trim();
  const school = profile.school.trim();
  const parts: string[] = [];
  parts.push(
    `面试官好${name ? `，我叫${name}` : ""}${school ? `，来自${school}` : ""}，今天要面试的是${jdLabel}。`
  );
  ev.forEach((x, i) => {
    const role = roleClause(roleFact(x.p), "pitch");
    const fact = pickBullet(x.entry.bullets, x.p.name.trim());
    const step = pickStep(x.p);
    const useStep = !!step && (!fact || !shareFact(step, fact));
    const extra = extraResult(x.p, [useStep ? step : "", fact].filter(Boolean).join("，"));
    if (!fact && !useStep && !extra) return;
    const lead = i === 0 ? "我在学校做过的项目里，最想讲的是" : "另一个是";
    parts.push(
      cnSpace(
        `${lead}「${x.p.name || "一个小项目"}」${role ? `，${role}` : ""}。${useStep ? toSent(step) : ""}${fact ? toSent(fact) : ""}${extra ? toSent(extra) : ""}`
      )
    );
  });
  if (!ev.length) parts.push("我做过的课程项目都在简历里，您可以随便挑一段问我。");
  parts.push("以上是我的基本情况，谢谢您。");
  return parts.join("");
}
