import { useState } from "react";
import type { Project, ProjectCards } from "../types";
import type { GapField, GapQuestion } from "../lib/gaps";
import { extraQuestion, mergeAnswers, questionsFor } from "../lib/gaps";
import { allQuestions } from "../lib/gaps";
import { extractCards } from "../lib/extract";
import {
  GhostButton,
  Labeled,
  Notice,
  PageTitle,
  PrimaryButton,
  inputCls,
} from "./common";

const CARD_LABELS: Array<{ key: keyof ProjectCards; label: string; hint: string }> = [
  { key: "done", label: "做了什么", hint: "功能与动作，越具体越好" },
  { key: "role", label: "你的角色", hint: "你在项目里的位置和分工" },
  { key: "stack", label: "技术栈", hint: "从原文识别出的技术关键词" },
  { key: "result", label: "结果或收获", hint: "数字结果、使用情况、个人成长" },
];

export function BreakdownPage({
  projects,
  onChange,
  onBack,
  onNext,
  onMaterials,
  focusGaps = false,
}: {
  projects: Project[];
  onChange: (p: Project[]) => void;
  onBack: () => void;
  onNext: () => void;
  /** 简化路径：自动生成故事与作品集，直达第 5 步投递材料 */
  onMaterials: () => void;
  /** 从第 3-5 步「还缺」提示跳转过来时，展开提问面板 */
  focusGaps?: boolean;
}) {
  const [error, setError] = useState("");
  const [answers, setAnswers] = useState<Record<string, Partial<Record<GapField, string>>>>({});
  const [panel, setPanel] = useState<Record<string, boolean>>({});

  const patchCard = (i: number, key: keyof ProjectCards, value: string) =>
    onChange(
      projects.map((p, idx) =>
        idx === i
          ? { ...p, cards: { ...p.cards, [key]: value }, cardsUserEdited: true }
          : p
      )
    );

  const reExtract = (i: number) =>
    onChange(
      projects.map((p, idx) =>
        idx === i ? { ...p, cards: extractCards(p), cardsUserEdited: false } : p
      )
    );

  const setAnswer = (pid: string, f: GapField, v: string) =>
    setAnswers((a) => ({ ...a, [pid]: { ...a[pid], [f]: v } }));

  const writeCards = (p: Project) => {
    const ans = answers[p.id] ?? {};
    if (!Object.values(ans).some((v) => v?.trim())) {
      setError("先回答至少一个问题，再点「写入卡片」。");
      return;
    }
    setError("");
    onChange(projects.map((x) => (x.id === p.id ? mergeAnswers(x, ans) : x)));
    setAnswers((a) => {
      const rest = { ...a };
      delete rest[p.id];
      return rest;
    });
  };

  const handleNext = (go: () => void) => {
    const empty = projects.findIndex(
      (p) => !p.cards.done.trim() && !p.cards.result.trim()
    );
    if (empty >= 0) {
      setError(
        `第 ${empty + 1} 个项目的卡片还是空的，请先填写「做了什么」或「结果或收获」，或点击「按原文重新抽取」。`
      );
      return;
    }
    setError("");
    go();
  };

  const ask = (p: Project): GapQuestion[] => {
    const qs = questionsFor(p);
    if (qs.length) return qs;
    const extra = extraQuestion(p);
    return extra ? [extra] : allQuestions(p);
  };

  return (
    <div>
      <PageTitle
        title="拆解项目"
        desc="已按规则从你的文本中抽出四张卡片。直接修改任意内容，改过的部分以你的为准。"
      />
      <Notice text={error} />
      <div className="space-y-5">
        {projects.map((p, i) => {
          const missing = questionsFor(p).length;
          const open = panel[p.id] ?? (missing > 0 || focusGaps);
          const list = ask(p);
          return (
            <section
              key={p.id}
              className="rounded-xl border border-rule bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="truncate text-sm font-semibold text-ink">
                  {i + 1}. {p.name || "未命名项目"}
                </h3>
                <div className="flex shrink-0 items-center gap-2">
                  {p.cardsUserEdited && (
                    <span className="text-xs text-ink2">已手动编辑</span>
                  )}
                  <button
                    type="button"
                    onClick={() => reExtract(i)}
                    className="rounded-[6px] border border-rule bg-card px-2.5 py-1 text-xs text-ink2 hover:border-ink2 hover:text-ink"
                  >
                    按原文重新抽取
                  </button>
                </div>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {CARD_LABELS.map(({ key, label, hint }) => (
                  <Labeled key={key} label={`${label} · ${hint}`}>
                    <textarea
                      className={inputCls + " min-h-24 leading-6"}
                      value={p.cards[key]}
                      onChange={(e) => patchCard(i, key, e.target.value)}
                    />
                  </Labeled>
                ))}
              </div>

              <div className="mt-4 border-t border-rule pt-2">
                <button
                  type="button"
                  onClick={() => setPanel({ ...panel, [p.id]: !open })}
                  className="inline-flex h-11 items-center text-sm text-ink"
                >
                  <span className="mr-1.5 text-xs text-ink2" aria-hidden="true">
                    {open ? "▾" : "▸"}
                  </span>
                  补充提问
                  <span className="ml-2 text-xs text-ink2">
                    {missing > 0 ? `缺 ${missing} 项` : "信息较完整，仍可再补充"}
                  </span>
                </button>
                {open && (
                  <div className="mt-1 space-y-3 pb-1">
                    <p className="text-xs leading-5 text-ink2/90">
                      这些提问由本地规则根据你的原文和上传的源文件生成，不调用在线模型；
                      你没写过的数字不会在问题里当成既成事实。
                    </p>
                    {missing === 0 && (
                      <p className="text-xs leading-5 text-ink2">
                        {list[0]?.field === "detail"
                          ? "五项关键信息都覆盖到了；下面这题是原文 / 源文件里还没说清的一处，答了会并入「做了什么」。"
                          : "关键信息都覆盖到了。下面的回答仍会合并进卡片，只答你想补的。"}
                      </p>
                    )}
                    {list.map((g) => (
                      <div key={g.field}>
                        <label className="block text-sm leading-6 text-ink">
                          {missing > 0
                            ? `【缺：${g.label}】`
                            : g.field === "detail"
                              ? `【可补充：${g.label}】`
                              : ""}
                          {g.q}
                        </label>
                        <input
                          className={inputCls + " mt-1.5 h-11"}
                          value={answers[p.id]?.[g.field] ?? ""}
                          placeholder={g.ph}
                          onChange={(e) => setAnswer(p.id, g.field, e.target.value)}
                        />
                      </div>
                    ))}
                    <div className="flex justify-end">
                      <PrimaryButton onClick={() => writeCards(p)} className="px-4">
                        写入卡片
                      </PrimaryButton>
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <GhostButton onClick={onBack}>← 返回导入</GhostButton>
        <div className="flex flex-wrap gap-2">
          <GhostButton onClick={() => handleNext(onNext)}>先生成故事 →</GhostButton>
          <PrimaryButton onClick={() => handleNext(onMaterials)}>
            直接出投递材料 →
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
