import { useEffect, useMemo, useRef, useState } from "react";
import type { InterviewQA, Project, ResumeEntry } from "../types";
import { generateInterview, generateResume } from "../lib/generate";
import { questionsFor } from "../lib/gaps";
import { coverLetter, pitchText } from "../lib/letter";
import { buildKitHtml, downloadKit } from "../lib/kit";
import { downloadResumePdf } from "../lib/pdf";
import {
  PROFILE_FIELDS,
  buildResumeHtml,
  compressPhoto,
  exportFileName,
  loadPhoto,
  loadProfile,
  resumeBodyHtml,
  resumePlainText,
  savePhoto,
  saveProfile,
  skillKeywords,
  type Profile,
  type ResumeBlock,
} from "../lib/resume";
import { EXAMPLE_JD, EXAMPLE_JDS } from "../data/example";
import {
  CopyButton,
  GhostButton,
  Labeled,
  Notice,
  PageTitle,
  PrimaryButton,
  inputCls,
} from "./common";

function generateAll(projects: Project[], jd: string) {
  return projects.map((p) => ({
    project: p,
    entry: generateResume(p, jd),
    qas: generateInterview(p, jd),
  }));
}

function resumeText(
  blocks: Array<{ project: Project; entry: ResumeEntry }>
): string {
  return blocks
    .map((b) => `${b.project.name}\n${b.entry.bullets.map((x) => `· ${x}`).join("\n")}`)
    .join("\n\n");
}

/** 简历条目分组列表：组内细分割线、左右留白更松 */
function Bullets({ items }: { items: string[] }) {
  if (!items.length)
    return (
      <p className="rounded-[12px] border border-dashed border-rule px-5 py-4 text-sm leading-6 text-ink2 sm:px-6">
        这份 JD 没有命中项目里的内容，可在第 1 步补充项目原文后再看。
      </p>
    );
  return (
    <ul className="divide-y divide-rule overflow-hidden rounded-[12px] border border-rule bg-card">
      {items.map((b, i) => (
        <li key={i} className="px-5 py-3.5 text-sm leading-7 text-ink sm:px-6">
          {b}
        </li>
      ))}
    </ul>
  );
}

export function JobPage({
  projects,
  jdText,
  onJd,
  onBack,
  onGaps,
  onRestart,
}: {
  projects: Project[];
  jdText: string;
  onJd: (t: string) => void;
  onBack: () => void;
  /** 「投递前检查」跳回拆解补充提问 */
  onGaps: () => void;
  onRestart: () => void;
}) {
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [blocks, setBlocks] = useState<
    Array<{ project: Project; entry: ResumeEntry; qas: InterviewQA[] }> | null
  >(null);
  const [shown, setShown] = useState<Record<string, "resume" | "qa">>({});
  const [jdOpen, setJdOpen] = useState(false);
  const [diff, setDiff] = useState(false);
  const [qaPos, setQaPos] = useState<Record<string, { i: number; show: boolean }>>({});
  const [resumeOpen, setResumeOpen] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [profile, setProfile] = useState<Profile>(() => loadProfile());
  const [skillOff, setSkillOff] = useState<string[]>([]);
  const [resumeCopied, setResumeCopied] = useState(false);
  const [photo, setPhoto] = useState<string>(() => loadPhoto());
  const [photoErr, setPhotoErr] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const profileGridRef = useRef<HTMLDivElement>(null);
  const photoBoxRef = useRef<HTMLDivElement>(null);

  const activePreset = EXAMPLE_JDS.find((j) => j.text === jdText)?.label ?? "";
  const jdLabel = activePreset || "自定义 JD";

  const allSkills = skillKeywords(projects);
  const chosenSkills = allSkills.filter((s) => !skillOff.includes(s));

  const resumeBlocks = (bl: typeof blocks): ResumeBlock[] =>
    (bl ?? []).map((b) => ({
      name: b.project.name,
      role: b.project.role || b.project.cards.role,
      period: b.project.period,
      bullets: b.entry.bullets,
    }));

  const previewHtml = useMemo(
    () =>
      blocks
        ? buildResumeHtml(profile, jdLabel, chosenSkills, resumeBlocks(blocks), photo)
        : "",
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [blocks, profile, jdLabel, allSkills.join("|"), skillOff.join("|"), photo]
  );

  // 求职信与自我介绍和本页条目同源，随岗位切换自动换版
  const coverParas = useMemo(
    () => (blocks ? coverLetter(projects, jdText, jdLabel, profile) : []),
    [blocks, projects, jdText, jdLabel, profile]
  );
  const pitch = useMemo(
    () => (blocks ? pitchText(projects, jdText, jdLabel, profile) : ""),
    [blocks, projects, jdText, jdLabel, profile]
  );

  const focusPart = (ref: { current: HTMLDivElement | null }) => {
    setResumeOpen(true);
    setTimeout(() => ref.current?.scrollIntoView({ block: "center" }), 60);
  };

  // 投递前检查：一行提示还缺什么，点击直达对应位置
  const checklist = useMemo(() => {
    if (!blocks) return [];
    const items: Array<{ label: string; act: () => void }> = [];
    if (!profile.name.trim() && !profile.school.trim())
      items.push({ label: "缺姓名·学校", act: () => focusPart(profileGridRef) });
    if (!profile.eduPeriod.trim() && !profile.school.trim())
      items.push({ label: "缺教育信息", act: () => focusPart(profileGridRef) });
    if (!photo) items.push({ label: "缺证件照", act: () => focusPart(photoBoxRef) });    if (
      blocks.some((b) =>
        questionsFor(b.project).some((q) => q.field === "result")
      )
    )
      items.push({ label: "缺项目结果数字", act: onGaps });
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks, profile, photo, onGaps]);

  const takeFile = async (f: File | undefined) => {
    if (!f) return;
    setPhotoErr("");
    try {
      const d = await compressPhoto(f);
      setPhoto(d);
      if (!savePhoto(d))
        setPhotoErr("照片已用于本页和下载，但太大没能存进本机，下次打开需重新上传。");
    } catch (e) {
      setPhotoErr(e instanceof Error ? e.message : "处理照片失败，请重试。");
    }
  };

  const printResume = () => {
    const w = iframeRef.current?.contentWindow;
    if (!w) return;
    w.focus();
    w.print();
  };

  const patchProfile = (key: keyof Profile, v: string) => {
    const np = { ...profile, [key]: v };
    setProfile(np);
    saveProfile(np);
  };

  const downloadResume = () => {
    if (!blocks) return;
    downloadKit(
      buildResumeHtml(profile, jdLabel, chosenSkills, resumeBlocks(blocks), photo),
      exportFileName(profile, jdLabel, "简历")
    );
  };

  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfErr, setPdfErr] = useState("");

  const downloadPdf = async () => {
    if (!blocks || pdfBusy) return;
    setPdfBusy(true);
    setPdfErr("");
    try {
      await downloadResumePdf(
        buildResumeHtml(profile, jdLabel, chosenSkills, resumeBlocks(blocks), photo),
        exportFileName(profile, jdLabel, "简历", "pdf")
      );
    } catch (e) {
      setPdfErr(
        (e instanceof Error ? e.message : "生成失败") + " 仍可用「打印 / 另存为 PDF」导出。"
      );
    } finally {
      setPdfBusy(false);
    }
  };

  const copyResume = () => {
    if (!blocks) return;
    navigator.clipboard
      ?.writeText(resumePlainText(profile, jdLabel, chosenSkills, resumeBlocks(blocks)))
      .catch(() => undefined)
      .finally(() => {
        setResumeCopied(true);
        setTimeout(() => setResumeCopied(false), 1500);
      });
  };

  const runGenerate = (jd: string) => {
    setBlocks(generateAll(projects, jd));
    setQaPos({});
    setJdOpen(false);
  };

  useEffect(() => {
    if (jdText.trim()) runGenerate(jdText);
    // 仅在进入本页时按已保存 JD 恢复结果
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = () => {
    if (!jdText.trim()) {
      setError("请先粘贴一则招聘 JD，或点「填入示例 JD」看看效果。");
      return;
    }
    setError("");
    runGenerate(jdText);
  };

  const switchPreset = (label: string, text: string) => {
    if (label === activePreset) return;
    setError("");
    onJd(text);
    runGenerate(text);
  };

  const exportKit = () => {
    if (!blocks) return;
    const usable = blocks.filter((b) => b.entry.bullets.length || b.project.story.problem.trim());
    if (!usable.length) {
      setError("还没有可导出的结果，先生成一次再导出。");
      return;
    }
    downloadKit(
      buildKitHtml(
        jdLabel,
        usable,
        resumeBodyHtml(profile, jdLabel, chosenSkills, resumeBlocks(usable), photo),
        coverParas
      ),
      exportFileName(profile, jdLabel, "投递材料")
    );
  };

  const copyAll = () => {
    if (!blocks) return;
    navigator.clipboard
      ?.writeText(resumeText(blocks.filter((b) => b.entry.bullets.length)))
      .catch(() => undefined)
      .finally(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      });
  };

  const jdTabCls = (on: boolean) =>
    "inline-flex h-11 items-center pb-0.5 text-sm " +
    (on ? "border-b-2 border-ink font-medium text-ink" : "text-ink2 hover:text-ink");

  return (
    <div>
      <PageTitle
        title="针对岗位"
        desc={
          <>
            <span className="whitespace-nowrap">粘贴</span>
            一则真实 JD，得到每个项目对应的<span className="whitespace-nowrap">简历条目</span>（动词开头、含结果）和面试预演题。
          </>
        }
      />
      <Notice text={error} />

      {blocks && !jdOpen ? (
        <section className="rounded-xl border border-rule bg-white px-4 shadow-sm sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <p className="text-sm text-ink">
              当前岗位：<span className="font-medium">{jdLabel}</span>
              <span className="text-xs text-ink2"> · 已生成条目和面试题</span>
            </p>
            <div className="flex">
              <button
                type="button"
                onClick={() => {
                  onJd(EXAMPLE_JD);
                  setJdOpen(true);
                }}
                className="inline-flex h-11 items-center px-2.5 text-sm text-ink2 hover:text-ink"
              >
                填入示例 JD
              </button>
              <button
                type="button"
                onClick={() => setJdOpen(true)}
                className="inline-flex h-11 items-center px-2.5 text-sm text-ink underline underline-offset-4"
              >
                展开原文
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-rule bg-white p-4 shadow-sm sm:p-5">
          <Labeled label="招聘 JD 原文">
            <textarea
              className={inputCls + " min-h-40 leading-6"}
              value={jdText}
              placeholder="把岗位描述整段贴进来即可，本步骤纯本地解析，不联网。"
              onChange={(e) => {
                onJd(e.target.value);
                setJdOpen(true);
              }}
            />
          </Labeled>
          <div className="mt-3 flex flex-wrap gap-2">
            <GhostButton onClick={() => onJd(EXAMPLE_JD)}>填入示例 JD</GhostButton>
            <PrimaryButton onClick={handleGenerate}>生成简历条目与面试题</PrimaryButton>
            {blocks && <GhostButton onClick={() => setJdOpen(false)}>收起</GhostButton>}
          </div>
        </section>
      )}

      {blocks && (
        <div className="mt-6">
          {checklist.length > 0 && (
            <p className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[10px] border border-rule bg-card px-4 py-2.5 text-xs leading-5 text-ink2">
              <span className="font-medium text-ink">投递前检查：</span>
              {checklist.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={c.act}
                  className="rounded-[6px] border border-rule bg-white px-2 py-0.5 text-ink2 underline-offset-2 transition hover:border-ink2 hover:text-ink hover:underline"
                >
                  {c.label}
                </button>
              ))}
              <span>· 点击直达对应位置</span>
            </p>
          )}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-rule">
            <div className="flex items-center gap-4 whitespace-nowrap sm:gap-5">
              {EXAMPLE_JDS.map((j) => (
                <button
                  key={j.label}
                  type="button"
                  onClick={() => switchPreset(j.label, j.text)}
                  className={jdTabCls(activePreset === j.label)}
                >
                  {j.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div role="group" aria-label="条目显示方式" className="rounded-[10px] border border-rule bg-card p-0.5">
                <button
                  type="button"
                  onClick={() => setDiff(false)}
                  className={"inline-flex h-9 items-center rounded-[8px] px-3 text-xs " + (!diff ? "bg-ink text-card" : "text-ink2 hover:text-ink")}
                >
                  当前岗位
                </button>
                <button
                  type="button"
                  onClick={() => setDiff(true)}
                  className={"inline-flex h-9 items-center rounded-[8px] px-3 text-xs " + (diff ? "bg-ink text-card" : "text-ink2 hover:text-ink")}
                >
                  对照
                </button>
              </div>
              <GhostButton onClick={copyAll} className="h-9 px-3 text-xs">
                {copied ? "已复制" : "复制全部简历条目"}
              </GhostButton>
              <GhostButton
                onClick={() => setResumeOpen(!resumeOpen)}
                className={"h-9 px-3 text-xs " + (resumeOpen ? "border-ink" : "")}
              >
                生成一页简历
              </GhostButton>
              <GhostButton
                onClick={() => setLetterOpen(!letterOpen)}
                className={"h-9 px-3 text-xs " + (letterOpen ? "border-ink" : "")}
              >
                求职信
              </GhostButton>
              <GhostButton onClick={exportKit} className="h-9 px-3 text-xs">
                导出投递材料
              </GhostButton>
            </div>
          </div>

          {resumeOpen && (
            <section className="rounded-xl border border-rule bg-white p-4 shadow-sm sm:p-5">
              <p className="text-sm font-medium text-ink">一页简历（A4 可打印）</p>
              <p className="mt-1 text-xs leading-5 text-ink2">
                个人信息和照片只保存在这台电脑浏览器里，全部选填；没填的不会出现在简历上，也不会替你编造。
                项目经历用当前岗位「{jdLabel}」的条目。
              </p>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(e) => {
                  void takeFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <div className="mt-4 grid gap-6 lg:grid-cols-2">
                <div>
                  <div ref={profileGridRef} className="grid gap-3 sm:grid-cols-2">
                    {PROFILE_FIELDS.map((f) => (
                      <Labeled key={f.key} label={`${f.label}（选填）`}>
                        <input
                          className={inputCls + " h-11"}
                          value={profile[f.key]}
                          placeholder={f.ph}
                          onChange={(e) => patchProfile(f.key, e.target.value)}
                        />
                      </Labeled>
                    ))}
                  </div>
                  <div ref={photoBoxRef} className="mt-4">
                    <p className="mb-1 text-xs text-ink2">证件照（选填，jpg / png，本地压缩，不上传服务器）</p>
                    {photo ? (
                      <div className="flex items-center gap-3">
                        <img
                          src={photo}
                          alt="证件照预览"
                          className="h-[116px] w-[83px] rounded-[2px] border border-rule object-cover"
                        />
                        <div className="flex flex-col items-start gap-2">
                          <button
                            type="button"
                            onClick={() => fileRef.current?.click()}
                            className="rounded-[6px] border border-rule bg-card px-2.5 py-1 text-xs text-ink2 hover:border-ink2 hover:text-ink"
                          >
                            更换照片
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPhoto("");
                              savePhoto("");
                              setPhotoErr("");
                            }}
                            className="rounded-[6px] border border-rule bg-card px-2.5 py-1 text-xs text-ink2 hover:border-ink2 hover:text-ink"
                          >
                            删除照片
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                          e.preventDefault();
                          void takeFile(e.dataTransfer.files?.[0]);
                        }}
                        className="flex h-28 w-full max-w-xs items-center justify-center rounded-[12px] border border-dashed border-rule bg-card text-xs text-ink2 transition hover:border-ink2 hover:text-ink"
                      >
                        点击选择或拖入证件照
                      </button>
                    )}
                    {photoErr && <p className="mt-1 text-xs text-ink2">{photoErr}</p>}
                  </div>
                  <div className="mt-4">
                    <p className="mb-1 text-xs text-ink2">自我评价（选填，不填则简历上没有这一段）</p>
                    <textarea
                      className={inputCls + " min-h-20 leading-6"}
                      value={profile.summary}
                      placeholder="一两句话，突出和岗位相关的特长或经历即可。"
                      onChange={(e) => patchProfile("summary", e.target.value)}
                    />
                  </div>
                  {allSkills.length > 0 && (
                    <div className="mt-4">
                      <p className="mb-2 text-xs text-ink2">
                        技能关键词（取自各项目技术栈，点击勾选或去掉，简历里自动分组）
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {allSkills.map((s) => {
                          const on = !skillOff.includes(s);
                          return (
                            <button
                              key={s}
                              type="button"
                              onClick={() =>
                                setSkillOff(on ? [...skillOff, s] : skillOff.filter((x) => x !== s))
                              }
                              className={
                                "inline-flex h-9 items-center rounded-[10px] border px-3 text-xs transition " +
                                (on
                                  ? "border-ink bg-ink text-card"
                                  : "border-rule bg-card text-ink2 hover:border-ink2")
                              }
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <p className="mb-2 text-xs text-ink2">实时预览（A4 比例，随右侧操作即时更新）</p>
                  <div
                    className="overflow-hidden rounded-[12px] border border-rule bg-white"
                    style={{ width: 794 * 0.45, height: 1123 * 0.45 }}
                  >
                    <iframe
                      ref={iframeRef}
                      title="简历预览"
                      srcDoc={previewHtml}
                      style={{
                        width: 794,
                        height: 1123,
                        border: 0,
                        transform: "scale(0.45)",
                        transformOrigin: "top left",
                      }}
                    />
                  </div>
                </div>
              </div>
              {pdfErr && <p className="mt-2 text-xs leading-5 text-ink2">{pdfErr}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                <PrimaryButton onClick={downloadPdf}>
                  {pdfBusy ? "正在生成 PDF…" : "下载简历 PDF"}
                </PrimaryButton>
                <PrimaryButton onClick={downloadResume}>下载简历 HTML</PrimaryButton>
                <GhostButton onClick={printResume}>打印 / 另存为 PDF</GhostButton>
                <GhostButton onClick={copyResume}>
                  {resumeCopied ? "已复制" : "复制纯文本"}
                </GhostButton>
                <GhostButton onClick={() => setResumeOpen(false)}>收起</GhostButton>
              </div>
            </section>
          )}

          {letterOpen && (
            <section className="mb-6 rounded-xl border border-rule bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink">
                  求职信 · 当前岗位：{jdLabel}
                </p>
                <CopyButton text={coverParas.join("\n\n")} />
              </div>
              <p className="mb-3 text-xs leading-5 text-ink2">
                由本地模板按这份 JD、已生成的简历条目和卡片事实写成，切岗位自动换版；没填的个人信息和没有的数字都不会出现。可在「导出投递材料」一并打包。
              </p>
              <div className="max-w-2xl space-y-3">
                {coverParas.map((t, i) => (
                  <p key={i} className="text-sm leading-7 text-ink">
                    {t}
                  </p>
                ))}
              </div>
            </section>
          )}
          <div className="space-y-8">
            {blocks.map(({ project, entry, qas }) => {
              const mode = shown[project.id] ?? "resume";
              const tabCls = (on: boolean) =>
                "inline-flex h-11 items-center pb-0.5 text-sm " +
                (on ? "border-b-2 border-ink font-medium text-ink" : "text-ink2 hover:text-ink");
              const pos = qaPos[project.id] ?? { i: 0, show: false };
              const qi = qas.length ? Math.min(pos.i, qas.length - 1) : 0;
              const qa = qas[qi];
              const ai = EXAMPLE_JDS.findIndex((j) => j.label === activePreset);
              const diffJds =
                ai < 0 ? EXAMPLE_JDS : [EXAMPLE_JDS[ai], ...EXAMPLE_JDS.slice(0, ai), ...EXAMPLE_JDS.slice(ai + 1)];
              return (
                <section key={project.id}>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 border-b border-rule">
                    <h3 className="text-[15px] font-semibold text-ink">
                      {project.name || "未命名项目"}
                    </h3>
                    <div className="flex items-center gap-4 sm:gap-5">
                      <button
                        type="button"
                        onClick={() => setShown({ ...shown, [project.id]: "resume" })}
                        className={tabCls(mode === "resume")}
                      >
                        简历条目
                      </button>
                      <button
                        type="button"
                        onClick={() => setShown({ ...shown, [project.id]: "qa" })}
                        className={tabCls(mode === "qa")}
                      >
                        面试预演 {qas.length} 问
                      </button>
                    </div>
                  </div>
                  {mode === "resume" ? (
                    diff ? (
                      <div className="grid gap-4 md:grid-cols-2">
                        {diffJds.map((j) => {
                          const be = generateResume(project, j.text);
                          return (
                            <div key={j.label}>
                              <p className="mb-2 text-xs text-ink2">
                                {j.label}
                                {j.label === activePreset && (
                                  <span className="ml-1.5 font-medium text-ink">· 当前</span>
                                )}
                              </p>
                              <Bullets items={be.bullets} />
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="max-w-2xl">
                        <Bullets items={entry.bullets} />
                        <div className="mt-2 flex justify-end">
                          <CopyButton text={resumeText([{ project, entry }])} />
                        </div>
                      </div>
                    )
                  ) : qas.length ? (
                    <div className="max-w-2xl">
                      <p className="text-xs tracking-wide text-ink2">
                        第 {qi + 1} / {qas.length} 问 · 先自己答，再展开要点
                      </p>
                      <p className="mt-3 text-[17px] leading-8 font-medium text-ink sm:text-lg">
                        {qa.question}
                      </p>
                      {pos.show ? (
                        <ul className="mt-4 divide-y divide-rule rounded-[12px] border border-rule bg-card">
                          {qa.points.map((pt, j) => (
                            <li key={j} className="px-5 py-3 text-[13px] leading-6 text-ink2 sm:px-6">
                              {pt}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-4 rounded-[12px] border border-dashed border-rule px-5 py-4 text-[13px] leading-6 text-ink2">
                          这道题备着 {qa.points.length} 句作答要点，答完再核对。
                        </p>
                      )}
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <GhostButton
                          onClick={() =>
                            setQaPos({ ...qaPos, [project.id]: { ...pos, show: !pos.show } })
                          }
                        >
                          {pos.show ? "收起要点" : "显示要点"}
                        </GhostButton>
                        <PrimaryButton
                          onClick={() =>
                            setQaPos({
                              ...qaPos,
                              [project.id]: { i: (qi + 1) % qas.length, show: false },
                            })
                          }
                        >
                          {qi + 1 >= qas.length ? "重新预演" : "下一题"}
                        </PrimaryButton>
                        <CopyButton
                          text={`Q. ${qa.question}\n${qa.points.map((p) => `  - ${p}`).join("\n")}`}
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="max-w-2xl rounded-[12px] border border-dashed border-rule px-5 py-4 text-sm text-ink2">
                      这份 JD 没问得出针对性题目，换一份或补充项目原文。
                    </p>
                  )}
                </section>
              );
            })}
          </div>

          {pitch && (
            <section className="mt-8 rounded-xl border border-rule bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-ink">
                  一分钟自我介绍 · 当前岗位：{jdLabel}
                </p>
                <CopyButton text={pitch} />
              </div>
              <p className="max-w-2xl text-sm leading-7 text-ink">{pitch}</p>
            </section>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <GhostButton onClick={onBack}>← 返回作品集</GhostButton>
        <div className="flex gap-2">
          <GhostButton onClick={onRestart}>重新开始</GhostButton>
        </div>
      </div>
    </div>
  );
}
