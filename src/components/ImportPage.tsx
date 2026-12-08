import { useState } from "react";
import type { Project, Screenshot, SrcFile } from "../types";
import { uid } from "../lib/uid";
import { extractCards } from "../lib/extract";
import {
  ACCEPT_ATTR,
  FILE_CAP,
  buildDigest,
  digestLine,
  isScanableName,
  scanFileText,
  stripDigest,
} from "../lib/sourceScan";
import { unzip } from "../lib/unzip";
import { GhostButton, Labeled, Notice, PageTitle, PrimaryButton, inputCls } from "./common";

function emptyProject(): Project {
  return {
    id: uid(),
    name: "",
    role: "",
    period: "",
    source: "",
    srcFiles: [],
    cards: { done: "", role: "", stack: "", result: "" },
    cardsUserEdited: false,
    story: { problem: "", action: "", result: "" },
    storyUserEdited: false,
    screenshots: [],
  };
}

const ZIP_CAP = 5 * 1024 * 1024;

/** 用源文件摘要重建说明与卡片；用户手改过的卡片不动 */
function withSrcFiles(p: Project, files: SrcFile[]): Project {
  const next: Project = {
    ...p,
    srcFiles: files,
    source: stripDigest(p.source) + buildDigest(files),
  };
  if (!next.name.trim()) next.name = files.find((f) => f.title)?.title ?? "";
  if (!next.cardsUserEdited) next.cards = extractCards(next);
  return next;
}

async function readText(files: File[]): Promise<{ picked: { path: string; text: string }[]; notes: string[] }> {
  const picked: { path: string; text: string }[] = [];
  const notes: string[] = [];
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      if (f.size > ZIP_CAP) {
        notes.push(`「${f.name}」超过 5MB，先删掉图片等大文件再打包。`);
        continue;
      }
      try {
        const entries = await unzip(f, isScanableName);
        for (const e of entries.slice(0, FILE_CAP)) {
          picked.push({ path: e.path, text: new TextDecoder("utf-8", { fatal: false }).decode(e.bytes) });
        }
        if (!entries.length) notes.push(`「${f.name}」里没有 README、配置或源码类文本文件。`);
      } catch (err) {
        notes.push(err instanceof Error ? err.message : `「${f.name}」解压失败。`);
      }
    } else if (isScanableName(f.name)) {
      picked.push({ path: f.name, text: await f.text() });
    } else {
      notes.push(`已忽略不支持的文件「${f.name}」（图片请用「上传截图」）。`);
    }
  }
  return { picked, notes };
}

/** 本地压缩截图，仅用于浏览器预览与作品集展示，不上传任何服务器 */
async function fileToShot(file: File): Promise<Screenshot> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(file);
  });
  const shrunk = await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const max = 960;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
  return { id: uid(), name: file.name, dataUrl: shrunk };
}

export function ImportPage({
  projects,
  onChange,
  onNext,
}: {
  projects: Project[];
  onChange: (p: Project[]) => void;
  onNext: (projects: Project[]) => void;
}) {
  const [error, setError] = useState("");

  const patch = (i: number, p: Partial<Project>) =>
    onChange(projects.map((old, idx) => (idx === i ? { ...old, ...p } : old)));

  const addProject = () => {
    if (projects.length >= 3) return;
    onChange([...projects, emptyProject()]);
  };

  const removeProject = (i: number) =>
    onChange(projects.filter((_, idx) => idx !== i));

  const addShots = async (i: number, files: FileList) => {
    const shots = await Promise.all(
      [...files].filter((f) => f.type.startsWith("image/")).map(fileToShot)
    );
    patch(i, { screenshots: [...projects[i].screenshots, ...shots].slice(0, 4) });
  };

  const [scanMsg, setScanMsg] = useState("");

  const addSrcFiles = async (i: number, list: FileList) => {
    const { picked, notes } = await readText([...list]);
    const p = projects[i];
    if (!picked.length) {
      setScanMsg(notes.join(" ") || "没有读到可解析的文本文件。");
      return;
    }
    let files = [...(p.srcFiles ?? [])];
    for (const c of picked) {
      if (files.length >= FILE_CAP && !files.some((x) => x.path === c.path)) {
        notes.push(`源文件最多保留 ${FILE_CAP} 个，后面的已跳过。`);
        break;
      }
      const sf = scanFileText(c.path, c.text);
      if (sf.truncated) notes.push(`「${c.path}」内容较长，只解析了前一部分。`);
      files = [...files.filter((x) => x.path !== sf.path), sf];
    }
    onChange(projects.map((x, idx) => (idx === i ? withSrcFiles(x, files) : x)));
    const line = digestLine(files);
    const repoNote =
      /(?:github|gitlab|gitee)\.com\//i.test(stripDigest(p.source))
        ? "仓库链接不会在线抓取，请下载后上传其中的文件。"
        : "";
    setScanMsg(
      [`已在本地解析 ${files.length} 个源文件${line ? "：" + line : "。"}`, repoNote, ...notes]
        .filter(Boolean)
        .join(" ")
    );
  };

  const removeSrcFile = (i: number, id: string) => {
    const p = projects[i];
    const files = (p.srcFiles ?? []).filter((f) => f.id !== id);
    onChange(projects.map((x, idx) => (idx === i ? withSrcFiles(x, files) : x)));
    setScanMsg(files.length ? "已移除该文件，摘要与卡片按剩余文件重算。" : "源文件已全部移除。");
  };

  const handleNext = () => {
    const usable = projects.filter(
      (p) =>
        p.source.trim().length >= 10 || p.name.trim() || (p.srcFiles?.length ?? 0) > 0
    );
    if (usable.length === 0) {
      setError(
        "还没有可拆解的内容：请至少为一个项目粘贴 README / 项目说明（10 字以上）、填写项目名称，或上传源文件。"
      );
      return;
    }
    setError("");
    onNext(usable);
  };

  return (
    <div>
      <PageTitle
        title="导入项目"
        desc={
          <>
            粘贴 README
            或项目说明就行，<span className="whitespace-nowrap">写不长也没关系</span>。名称、角色、时间不必先填满：能认出来的会自动填，缺的下一步会问。支持
            1 - 3 个项目。
          </>
        }
      />
      <Notice text={error} />
      <Notice text={scanMsg} />
      <div className="space-y-5">
        {projects.map((p, i) => (
          <section
            key={p.id}
            className="rounded-xl border border-rule bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">
                项目 {i + 1}
              </h3>
              {projects.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeProject(i)}
                  className="text-xs text-ink2 hover:text-ink"
                >
                  移除
                </button>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Labeled label="项目名称">
                <input
                  className={inputCls}
                  value={p.name}
                  placeholder="如：校园失物招领平台"
                  onChange={(e) => patch(i, { name: e.target.value })}
                />
              </Labeled>
              <Labeled label="你的角色">
                <input
                  className={inputCls}
                  value={p.role}
                  placeholder="如：独立开发者 / 前端负责"
                  onChange={(e) => patch(i, { role: e.target.value })}
                />
              </Labeled>
              <Labeled label="时间">
                <input
                  className={inputCls}
                  value={p.period}
                  placeholder="如：2025 年 3 月 - 6 月"
                  onChange={(e) => patch(i, { period: e.target.value })}
                />
              </Labeled>
            </div>
            <div className="mt-3">
              <Labeled label="README / 项目说明（直接粘贴即可）">
                <textarea
                  className={inputCls + " min-h-36 leading-6"}
                  value={p.source}
                  placeholder="粘贴项目介绍、README 正文或课程报告。写不长也没关系，一两句即可；名称、角色、时间不必先填满，缺的信息下一步会用提问补齐。"
                  onChange={(e) => patch(i, { source: e.target.value })}
                />
              </Labeled>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <label className="cursor-pointer rounded-[6px] border border-dashed border-rule px-3 py-1.5 text-xs text-ink2 hover:border-ink2 hover:text-ink">
                + 上传截图（仅本地预览，不上传服务器）
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) void addShots(i, e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
              <label className="cursor-pointer rounded-[6px] border border-dashed border-rule px-3 py-1.5 text-xs text-ink2 hover:border-ink2 hover:text-ink">
                + 上传源文件（README / package.json / 源码 / .zip，本地解析）
                <input
                  type="file"
                  accept={ACCEPT_ATTR}
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files?.length) void addSrcFiles(i, e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
              {p.screenshots.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {p.screenshots.map((s) => (
                    <span key={s.id} className="relative">
                      <img
                        src={s.dataUrl}
                        alt={s.name}
                        className="h-14 w-20 rounded-[4px] border border-rule object-cover"
                      />
                      <button
                        type="button"
                        aria-label="删除截图"
                        onClick={() =>
                          patch(i, {
                            screenshots: p.screenshots.filter(
                              (x) => x.id !== s.id
                            ),
                          })
                        }
                        className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-ink text-[10px] leading-none text-white"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            {(p.srcFiles?.length ?? 0) > 0 && (
              <div className="mt-3 rounded-[8px] border border-rule bg-white/60 p-3">
                <div className="text-xs font-semibold text-ink">从源文件看到的信息</div>
                <p className="mt-1 text-xs leading-5 text-ink2">
                  浏览器本地解析，未上传任何内容；结果已并入下方说明与卡片，可随时移除单个文件。
                </p>
                <ul className="mt-2 space-y-1.5">
                  {(p.srcFiles ?? []).map((f) => {
                    const bits = [
                      f.title ? `名称候选「${f.title}」` : "",
                      f.stack.length ? `技术栈 ${f.stack.join("、")}` : "",
                      f.points.length ? `功能要点 ${f.points.length} 条` : "",
                      f.modules.length ? `模块 ${f.modules.slice(0, 3).join("、")}` : "",
                      f.truncated ? "内容过长已截断" : "",
                    ].filter(Boolean);
                    return (
                      <li key={f.id} className="flex items-start gap-2 text-xs leading-5">
                        <button
                          type="button"
                          aria-label={`移除 ${f.path}`}
                          onClick={() => removeSrcFile(i, f.id)}
                          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-rule text-[10px] leading-none text-ink2 hover:border-ink hover:text-ink"
                        >
                          ×
                        </button>
                        <span className="text-ink">
                          {f.path}
                          <span className="ml-1.5 text-ink2">
                            {bits.length ? bits.join("；") : "未识别出可用信息"}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </section>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <GhostButton onClick={addProject}>
          + 添加项目（最多 3 个）
        </GhostButton>
        <PrimaryButton onClick={handleNext}>下一步：自动拆解 →</PrimaryButton>
      </div>
    </div>
  );
}
