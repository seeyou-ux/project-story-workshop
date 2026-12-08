import { useEffect, useMemo, useState } from "react";
import type { AppState, Project, StepId } from "./types";
import { extractCards, extractTitle } from "./lib/extract";
import { generateStory } from "./lib/generate";
import { gapSummary } from "./lib/gaps";
import { makeExampleProjects, EXAMPLE_JD } from "./data/example";
import { clearState, loadState, saveState } from "./lib/storage";
import { uid } from "./lib/uid";
import { Stepper } from "./components/common";
import { HomePage } from "./components/HomePage";
import { ImportPage } from "./components/ImportPage";
import { BreakdownPage } from "./components/BreakdownPage";
import { StoryPage } from "./components/StoryPage";
import { PortfolioPage } from "./components/PortfolioPage";
import { JobPage } from "./components/JobPage";

function emptyProject(): Project {
  return {
    id: uid(),
    name: "",
    role: "",
    period: "",
    source: "",
    cards: { done: "", role: "", stack: "", result: "" },
    cardsUserEdited: false,
    story: { problem: "", action: "", result: "" },
    storyUserEdited: false,
    screenshots: [],
  };
}

function freshState(): AppState {
  return {
    step: "home",
    projects: [emptyProject()],
    jdText: "",
    portfolioStyle: "academic",
    visited: ["home"],
  };
}

/** 未编辑过卡片的项目，重新按规则抽取；名称为空时从原文提取标题 */
function ensureCards(ps: Project[]): Project[] {
  return ps.map((p) => {
    const base = p.name.trim() ? p : { ...p, name: extractTitle(p.source) };
    return base.cardsUserEdited || base.cards.done
      ? base
      : { ...base, cards: extractCards(base) };
  });
}

/** 未编辑过故事的项目，重新按模板生成 */
function ensureStories(ps: Project[]): Project[] {
  return ps.map((p) => {
    if (p.storyUserEdited || p.story.problem) return p;
    const withCards = p.cards.done ? p : { ...p, cards: extractCards(p) };
    return { ...withCards, story: generateStory(withCards) };
  });
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState() ?? freshState());
  const [focusGaps, setFocusGaps] = useState(false);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const setStep = (step: StepId) =>
    setState((s) => ({
      ...s,
      step,
      visited: s.visited.includes(step) ? s.visited : [...s.visited, step],
    }));

  const goto = (step: StepId) => {
    if (step !== "breakdown") setFocusGaps(false);
    setState((s) => {
      let projects = s.projects;
      if (step === "breakdown" || step === "story" || step === "portfolio" || step === "job")
        projects = ensureCards(projects);
      if (step === "story" || step === "portfolio" || step === "job")
        projects = ensureStories(projects);
      return {
        ...s,
        projects,
        step,
        // 进第 5 步时若还没贴 JD，自动填入当前岗位的示例 JD，结果直接可见
        jdText: step === "job" && !s.jdText.trim() ? EXAMPLE_JD : s.jdText,
        visited: s.visited.includes(step) ? s.visited : [...s.visited, step],
      };
    });
  };

  /** 简化路径：自动生成故事、作品集用当前版式，直达第 5 步已生成的投递材料 */
  const goToMaterials = () => {
    if ("job" !== state.step) setFocusGaps(false);
    setState((s) => ({
      ...s,
      projects: ensureStories(ensureCards(s.projects)),
      jdText: s.jdText.trim() ? s.jdText : EXAMPLE_JD,
      step: "job",
      visited: [...new Set<StepId>([...s.visited, "story", "portfolio", "job"])],
    }));
  };

  const startDemo = () => {
    // 演示直达第 5 步：示例数据全部填好、前端 JD 已生成；步骤条仍可回 1-4 修改
    setState((s) => ({
      ...s,
      projects: ensureStories(ensureCards(makeExampleProjects())),
      jdText: EXAMPLE_JD,
      step: "job",
      visited: [
        ...new Set<StepId>([...s.visited, "import", "breakdown", "story", "portfolio", "job"]),
      ],
    }));
  };

  const startImport = () =>
    setState((s) => {
      const hasBlank = s.projects.some((p) => !p.name && !p.source);
      const projects =
        hasBlank || s.projects.length >= 3
          ? s.projects
          : [...s.projects, emptyProject()];
      return {
        ...s,
        projects,
        step: "import",
        visited: [...new Set<StepId>([...s.visited, "import"])],
      };
    });

  const [confirmRestart, setConfirmRestart] = useState(false);

  const restart = () => {
    clearState();
    setState(freshState());
    setConfirmRestart(false);
  };

  const setProjects = (projects: Project[]) => setState((s) => ({ ...s, projects }));

  const content = useMemo(() => {
    switch (state.step) {
      case "home":
        return <HomePage onDemo={startDemo} onImport={startImport} />;
      case "import":
        return (
          <ImportPage
            projects={state.projects}
            onChange={setProjects}
            onNext={(usable) => {
              setState((s) => ({ ...s, projects: ensureCards(usable) }));
              goto("breakdown");
            }}
          />
        );
      case "breakdown":
        return (
          <BreakdownPage
            projects={state.projects}
            onChange={setProjects}
            focusGaps={focusGaps}
            onBack={() => goto("import")}
            onNext={() => {
              setState((s) => ({ ...s, projects: ensureStories(s.projects) }));
              goto("story");
            }}
            onMaterials={goToMaterials}
          />
        );
      case "story":
        return (
          <StoryPage
            projects={state.projects}
            onChange={setProjects}
            onBack={() => goto("breakdown")}
            onNext={() => goto("portfolio")}
            onToJob={goToMaterials}
          />
        );
      case "portfolio":
        return (
          <PortfolioPage
            projects={state.projects}
            style={state.portfolioStyle}
            onStyle={(portfolioStyle) =>
              setState((s) => ({ ...s, portfolioStyle }))
            }
            onBack={() => goto("story")}
            onNext={() => goto("job")}
            onToJob={goToMaterials}
          />
        );
      case "job":
        return (
          <JobPage
            projects={state.projects}
            jdText={state.jdText}
            onJd={(jdText) => setState((s) => ({ ...s, jdText }))}
            onBack={() => goto("portfolio")}
            onGaps={() => {
              setFocusGaps(true);
              goto("breakdown");
            }}
            onRestart={() => setConfirmRestart(true)}
          />
        );
    }
  }, [state]);

  const gapText = useMemo(() => gapSummary(state.projects), [state.projects]);

  return (
    <div className="min-h-screen">
      <header className="border-b border-rule">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:h-16 sm:px-6">
          <button
            type="button"
            onClick={() => setStep("home")}
            className="flex items-center gap-2.5"
          >
            <span
              aria-hidden="true"
              className="flex h-[22px] w-[22px] items-center justify-center rounded-[4px] bg-ink text-[13px] font-medium leading-none text-white"
            >
              故
            </span>
            <span className="text-[15px] font-bold tracking-tight text-ink sm:text-base">
              项目故事工坊
            </span>
          </button>
          {state.step !== "home" &&
            (confirmRestart ? (
              <span className="flex items-center gap-2 text-xs">
                <span className="text-ink2">清空当前内容，回到首页？</span>
                <button
                  type="button"
                  onClick={restart}
                  className="inline-flex h-11 items-center rounded-[10px] bg-ink px-4 text-sm text-card"
                >
                  确认
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmRestart(false)}
                  className="inline-flex h-11 items-center px-2 text-ink2 hover:text-ink"
                >
                  取消
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmRestart(true)}
                className="inline-flex h-11 shrink-0 items-center px-2 text-xs text-ink2 underline-offset-4 hover:text-ink hover:underline"
              >
                重新开始
              </button>
            ))}
        </div>
      </header>
      {state.step !== "home" && (
        <Stepper
          current={state.step}
          visited={state.visited}
          onJump={goto}
          allow={
            state.step !== "import" && state.projects.some((p) => p.name.trim() || p.source.trim())
              ? ["job"]
              : []
          }
        />
      )}
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        {gapText && ["story", "portfolio", "job"].includes(state.step) && (
          <button
            type="button"
            onClick={() => {
              setFocusGaps(true);
              goto("breakdown");
            }}
            className="mb-4 inline-flex min-h-11 w-full items-center rounded-[10px] border border-rule bg-card px-4 text-left text-xs leading-5 text-ink2 transition hover:border-ink2 hover:text-ink"
          >
            还缺：{gapText} · 点击回到拆解补充
          </button>
        )}
        {content}
      </main>
      <footer className="pb-8 text-center text-xs text-ink2/70">
        项目故事工坊 · 2026 Qoder 高校创造力大赛 StudyHack 赛道 · 数据仅保存在本地浏览器
      </footer>
    </div>
  );
}
