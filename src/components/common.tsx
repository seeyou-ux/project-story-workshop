import { useEffect, useRef, useState, type ReactNode } from "react";
import type { StepId } from "../types";

export const STEP_ORDER: Array<{ id: StepId; label: string }> = [
  { id: "import", label: "导入" },
  { id: "breakdown", label: "拆解" },
  { id: "story", label: "故事" },
  { id: "portfolio", label: "作品集" },
  { id: "job", label: "针对岗位" },
];

export function Stepper({
  current,
  visited,
  onJump,
  allow = [],
}: {
  current: StepId;
  visited: StepId[];
  onJump: (s: StepId) => void;
  /** 未走过但也允许直接进入的步骤（简化路径：随时可到「针对岗位」） */
  allow?: StepId[];
}) {
  const activeRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [current]);

  return (
    <nav
      aria-label="流程步骤"
      className="sticky top-0 z-10 border-b border-rule bg-paper/95 backdrop-blur"
    >
      <ol className="mx-auto flex max-w-4xl items-center gap-5 overflow-x-auto px-4 text-sm whitespace-nowrap sm:gap-7 sm:px-6">
        {STEP_ORDER.map((s, i) => {
          const active = s.id === current;
          const clickable = visited.includes(s.id) || allow.includes(s.id);
          const done = clickable && !active;
          return (
            <li key={s.id} ref={active ? activeRef : undefined} className="shrink-0">
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onJump(s.id)}
                className={
                  "inline-flex h-11 items-center transition " +
                  (active
                    ? "border-b-2 border-ink font-medium text-ink"
                    : done
                      ? "text-ink2 hover:text-ink"
                      : "cursor-not-allowed text-ink/35")
                }
              >
                <span className="mr-1.5 text-xs text-ink2">0{i + 1}</span>
                {s.label}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function PageTitle({
  title,
  desc,
  children,
}: {
  title: string;
  desc: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
          {title}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink2">{desc}</p>
      </div>
      {children}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  className = "",
}: {
  children: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "inline-flex h-11 items-center justify-center rounded-[10px] bg-ink px-5 text-sm font-medium text-card transition hover:bg-ink/85 active:translate-y-px " +
        className
      }
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  className = "",
}: {
  children: ReactNode;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "inline-flex h-11 items-center justify-center rounded-[10px] border border-rule bg-card px-4 text-sm text-ink transition hover:border-ink2 " +
        className
      }
    >
      {children}
    </button>
  );
}

export function Notice({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p
      role="alert"
      className="mb-4 rounded-[6px] border border-ink/20 bg-white px-4 py-2.5 text-sm leading-6 text-ink"
    >
      {text}
    </p>
  );
}

export function Labeled({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-ink2">{label}</span>
      {children}
    </label>
  );
}

export const inputCls =
  "w-full rounded-[6px] border border-rule bg-white px-3 py-2 text-sm leading-6 text-ink outline-none transition focus:border-ink";

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard
          ?.writeText(text)
          .catch(() => undefined)
          .finally(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          });
      }}
      className="rounded-[6px] border border-rule bg-card px-2.5 py-1 text-xs text-ink2 hover:border-ink2 hover:text-ink"
    >
      {copied ? "已复制" : "复制"}
    </button>
  );
}
