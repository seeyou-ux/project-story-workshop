export interface ProjectCards {
  /** 做了什么 */
  done: string;
  /** 你的角色 */
  role: string;
  /** 技术栈 */
  stack: string;
  /** 结果或收获 */
  result: string;
}

export interface StorySections {
  problem: string;
  action: string;
  result: string;
}

export interface Screenshot {
  id: string;
  name: string;
  dataUrl: string;
}

/** 导入页上传的源文件在本地解析后的摘要（只存抽取结果，不存原文） */
export interface SrcFile {
  id: string;
  /** 文件名；来自 zip 时含相对路径 */
  path: string;
  /** 识别出的技术栈 */
  stack: string[];
  /** package.json name / README 首行等候选项目名 */
  title: string;
  /** README 里的功能要点 */
  points: string[];
  /** 源码里的模块 / 组件 / 路由名 */
  modules: string[];
  /** 内容过长被截断 */
  truncated: boolean;
}

export interface Project {
  id: string;
  name: string;
  role: string;
  period: string;
  /** 用户粘贴的 README / 项目说明原文（末尾可能带源文件解析摘要） */
  source: string;
  /** 本地解析过的源文件 */
  srcFiles?: SrcFile[];
  cards: ProjectCards;
  /** 卡片是否被用户手动编辑过（编辑过则以用户为准，不再覆盖） */
  cardsUserEdited: boolean;
  story: StorySections;
  storyUserEdited: boolean;
  screenshots: Screenshot[];
}

export interface ResumeEntry {
  projectId: string;
  bullets: string[];
}

export interface InterviewQA {
  projectId: string;
  question: string;
  points: string[];
}

export type PortfolioStyle = "academic" | "showcase" | "onepage";

export type StepId =
  | "home"
  | "import"
  | "breakdown"
  | "story"
  | "portfolio"
  | "job";

export interface AppState {
  step: StepId;
  projects: Project[];
  jdText: string;
  portfolioStyle: PortfolioStyle;
  /** 记录用户是否曾经进入过某一步，用于步骤条可点击 */
  visited: StepId[];
}
