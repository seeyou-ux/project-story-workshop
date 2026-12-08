import { useState } from "react";
import type { Project, StorySections } from "../types";
import {
  CopyButton,
  GhostButton,
  Notice,
  PageTitle,
  PrimaryButton,
} from "./common";

const SECTIONS: Array<{ key: keyof StorySections; label: string; hint: string }> = [
  { key: "problem", label: "问题", hint: "当时遇到了什么" },
  { key: "action", label: "行动", hint: "你做了什么" },
  { key: "result", label: "结果", hint: "带来了什么" },
];

function storyText(p: Project): string {
  return `【${p.name}】\n问题：${p.story.problem}\n行动：${p.story.action}\n结果：${p.story.result}`;
}

export function StoryPage({
  projects,
  onChange,
  onBack,
  onNext,
  onToJob,
}: {
  projects: Project[];
  onChange: (p: Project[]) => void;
  onBack: () => void;
  onNext: () => void;
  /** 跳过作品集，直接生成第 5 步投递材料 */
  onToJob: () => void;
}) {
  const [error, setError] = useState("");

  const patch = (i: number, key: keyof StorySections, value: string) =>
    onChange(
      projects.map((p, idx) =>
        idx === i
          ? {
              ...p,
              story: { ...p.story, [key]: value },
              storyUserEdited: true,
            }
          : p
      )
    );

  const handleNext = () => {
    const empty = projects.findIndex((p) => !p.story.problem.trim());
    if (empty >= 0) {
      setError(`第 ${empty + 1} 个项目的故事还是空的，请先补写「问题」部分。`);
      return;
    }
    setError("");
    onNext();
  };

  return (
    <div>
      <PageTitle
        title="项目故事"
        desc="每个项目都已生成「问题 - 行动 - 结果」三段叙事。像在跟人讲故事一样读一遍，不顺口就直接改。"
      />
      <Notice text={error} />
      <div className="space-y-5">
        {projects.map((p, i) => (
          <section
            key={p.id}
            className="rounded-xl border border-rule bg-white p-4 shadow-sm sm:p-6"
          >
            <div className="mb-2 flex items-center justify-between gap-2 border-b border-rule pb-3">
              <h3 className="truncate text-[15px] font-semibold text-ink">
                {i + 1}. {p.name || "未命名项目"}
              </h3>
              <div className="flex shrink-0 items-center gap-2">
                {p.storyUserEdited && (
                  <span className="text-xs text-ink2">已手动编辑</span>
                )}
                <CopyButton text={storyText(p)} />
              </div>
            </div>
            <div>
              {SECTIONS.map(({ key, label, hint }, idx) => (
                <div
                  key={key}
                  className={
                    "flex flex-col gap-1 sm:flex-row sm:gap-5 " +
                    (idx < SECTIONS.length - 1 ? "border-b border-rule/70 py-3" : "pt-3")
                  }
                >
                  <div className="flex shrink-0 items-baseline gap-2 pt-1.5 sm:w-16">
                    <span className="text-sm font-semibold text-ink">
                      {label}
                    </span>
                    <span className="text-[11px] text-ink2/70 sm:hidden">{hint}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="mb-1 hidden text-[11px] text-ink2/70 sm:block">
                      {hint}
                    </span>
                    <textarea
                      className="w-full resize-none border-0 bg-transparent p-0 text-sm leading-7 text-ink outline-none"
                      value={p.story[key]}
                      onChange={(e) => patch(i, key, e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <GhostButton onClick={onBack}>← 返回拆解</GhostButton>
        <div className="flex flex-wrap gap-2">
          <GhostButton onClick={onToJob}>跳过，先针对岗位 →</GhostButton>
          <PrimaryButton onClick={handleNext}>下一步：生成作品集 →</PrimaryButton>
        </div>
      </div>
    </div>
  );
}
