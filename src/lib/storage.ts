import type { AppState } from "../types";

const KEY = "project-story-workshop-v1";

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppState;
    if (!Array.isArray(parsed.projects) || !parsed.step) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // 截图 dataURL 过大时可能超出配额，去掉截图后重试一次
    try {
      const slim: AppState = {
        ...state,
        projects: state.projects.map((p) => ({ ...p, screenshots: [] })),
      };
      localStorage.setItem(KEY, JSON.stringify(slim));
    } catch {
      /* 静默失败：进度不保存也不影响使用 */
    }
  }
}

export function clearState(): void {
  localStorage.removeItem(KEY);
}
