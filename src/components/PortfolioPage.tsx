import { useMemo, useRef } from "react";
import type { PortfolioStyle, Project } from "../types";
import {
  PORTFOLIO_STYLES,
  buildPortfolioHtml,
  downloadPortfolio,
} from "../lib/portfolio";
import { GhostButton, PageTitle, PrimaryButton } from "./common";

export function PortfolioPage({
  projects,
  style,
  onStyle,
  onBack,
  onNext,
  onToJob,
}: {
  projects: Project[];
  style: PortfolioStyle;
  onStyle: (s: PortfolioStyle) => void;
  onBack: () => void;
  onNext: () => void;
  /** 跳过排版挑选，直接生成第 5 步投递材料 */
  onToJob: () => void;
}) {
  const html = useMemo(() => buildPortfolioHtml(projects, style), [projects, style]);
  const frameRef = useRef<HTMLIFrameElement>(null);

  return (
    <div>
      <PageTitle
        title="作品集"
        desc="三套排版任选，右侧实时预览。导出的是单文件 HTML，样式全部内联，打开即可转发。"
      />
      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <div className="space-y-2">
          {PORTFOLIO_STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onStyle(s.id)}
              className={[
                "w-full rounded-[8px] border p-3.5 text-left transition",
                style === s.id
                  ? "border-ink bg-white shadow-sm"
                  : "border-rule bg-white hover:border-ink2",
              ].join(" ")}
            >
              <span
                className={
                "block text-sm font-semibold text-ink"
                }
              >
                {s.label}
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-ink2">
                {s.desc.split("，").map((seg, i, arr) => (
                  <span key={seg} className="whitespace-nowrap">
                    {seg}
                    {i < arr.length - 1 && "，"}
                  </span>
                ))}
              </span>
            </button>
          ))}
          <div className="flex flex-col gap-2 pt-2">
            <PrimaryButton onClick={() => downloadPortfolio(html)}>
              下载 HTML 文件
            </PrimaryButton>
            <GhostButton
              onClick={() => frameRef.current?.contentWindow?.print()}
            >
              打印 / 存为 PDF
            </GhostButton>
          </div>
          <p className="pt-1 text-xs leading-5 text-ink2/80">
            提示：单页投递版自带打印样式，打印时选择「另存为 PDF」即可。
          </p>
        </div>
        <div className="rounded-xl border border-rule bg-white p-2 shadow-sm">
          <iframe
            ref={frameRef}
            title="作品集实时预览"
            srcDoc={html}
            className="h-[560px] w-full rounded-[4px] border-0 lg:h-[calc(100vh-220px)]"
          />
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <GhostButton onClick={onBack}>← 返回故事</GhostButton>
        <div className="flex flex-wrap gap-2">
          <GhostButton onClick={onToJob}>跳过，先针对岗位 →</GhostButton>
          <PrimaryButton onClick={onNext}>下一步：针对岗位 →</PrimaryButton>
        </div>
      </div>
    </div>
  );
}
