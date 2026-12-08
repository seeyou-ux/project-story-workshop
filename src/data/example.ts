import type { Project, Screenshot } from "../types";
import { EXAMPLE_SHOTS } from "./exampleShots";

export const EXAMPLE_README_A = `项目名称：校园失物招领平台

这是我在大二下学期独立完成的一个网页应用，用来解决校园里失物信息分散、找回效率低的问题。
之前同学的失物信息散落在班级群、朋友圈和各个楼栋的公告栏里，捡到的人和丢失的人很难对上。

我独立设计并开发了这个平台，用 React 搭建了前端界面，实现了三个核心流程：
1. 发布：捡到物品的人可以填写物品名称、拾取地点和时间，并上传照片；
2. 搜索：丢失物品的人可以按关键词和地点筛选，还支持模糊匹配物品名称；
3. 认领：双方匹配后走一个简单的认领确认流程，由管理同学线下核对。

技术上使用 React + TypeScript 组织页面和状态，数据先用 localStorage 做本地持久化，后期接入了学院提供的简易接口。为了让同学在手机上也能方便使用，页面做了移动端适配。

项目在学院内试用了两周，共有 60 多名同学访问，帮助找回了 20 多件失物，包括校园卡、耳机、水杯和教材。这段经历让我完整体验了一次从发现问题到上线验证的过程。`;

export const EXAMPLE_README_B = `校园课程实验数据可视化小工具

这是数字信号处理课程实验课上，我和两位同学一起做的小工具。我主要负责数据处理和图表两部分。

实验课的场景是：每组都会导出一份 CSV 格式的实验数据，以前大家要手工把数据抄到 Excel 里再一张张画折线图，一组 8 个数据点要画两三个图，画图和分析占去了大半时间，不同组画出来的图还没法比较。

我做的事情：
1. 用 PapaParse 解析实验导出的 CSV 文件，处理缺失值和单位不一致的问题；
2. 用 Chart.js 渲染可交互的折线图和柱状图，支持按实验次数和通道筛选；
3. 把常用图表配置成模板，同学导入数据后可以一键套用。

技术栈：JavaScript、PapaParse、Chart.js，纯前端实现，用一个静态页面就能打开。

效果：一个班的实验报告图表时间从平均 40 分钟缩短到 10 分钟左右，这个工具在实验课的 6 个小组里都用了起来，后来被老师放进了课程通知里推荐给下一届。`;

export const EXAMPLE_JD = `【招聘】某互联网科技公司 · 前端开发实习生（可远程，每周 4 天以上）

岗位职责：
1. 参与公司官网与业务后台前端页面的开发与维护；
2. 与设计、后端协作，将设计稿高保真还原为可交互页面；
3. 参与前端组件库的建设与文档整理。

任职要求：
1. 计算机相关专业在校生，熟悉 JavaScript / TypeScript，了解 React 框架；
2. 理解 HTTP 基础，能配合完成接口联调；
3. 有完整的个人项目或课程设计经历，能讲清楚自己在项目中的角色和产出；
4. 了解 HTML / CSS 布局，做过移动端适配者优先；
5. 每周到岗 4 天以上，实习期 3 个月起。

加分项：有开源贡献、技术博客，或数据处理 / 可视化相关项目经验。`;

export const EXAMPLE_JD_DATA = `【招聘】某数据分析服务公司 · 数据分析实习生（可远程，每周 3 天以上）

岗位职责：
1. 参与业务数据的清洗与整理，处理缺失值、异常值和口径不一致的问题；
2. 用 Excel、Python 或 Chart.js 等工具制作图表，把分析结果可视化；
3. 把重复的取数和分析步骤做成模板，供团队复用；
4. 协助把分析结论讲给非技术同学和业务方听。

任职要求：
1. 在校生，专业不限，会用 SQL 做基本查询，熟悉 Excel 数据透视表；
2. 了解 Python 或 R 至少一种，在课程作业或项目里做过数据处理；
3. 有数据可视化项目经验，用过 Chart.js、ECharts 或 Matplotlib 者优先；
4. 表达清楚，能把一次分析从数据到结论讲明白；
5. 每周到岗 3 天以上，实习期 2 个月起。

加分项：有完整个人项目、技术博客，或帮同学把实验数据整理成图表的经历。`;

export const EXAMPLE_JDS: Array<{ label: string; text: string }> = [
  { label: "前端开发实习生", text: EXAMPLE_JD },
  { label: "数据分析实习生", text: EXAMPLE_JD_DATA },
];

function baseProject(): Omit<Project, "id" | "name" | "role" | "period" | "source"> {
  return {
    cards: { done: "", role: "", stack: "", result: "" },
    cardsUserEdited: false,
    story: { problem: "", action: "", result: "" },
    storyUserEdited: false,
    screenshots: [],
  };
}

function shots(pairs: Array<[string, string]>): Screenshot[] {
  return pairs.map(([name, dataUrl], i) => ({ id: `shot-${name}-${i}`, name, dataUrl }));
}

export function makeExampleProjects(): Project[] {
  return [
    {
      id: "example-a",
      name: "校园失物招领平台",
      role: "独立开发者",
      period: "2025 年 3 月 - 6 月（大二下学期）",
      source: EXAMPLE_README_A,
      ...baseProject(),
      screenshots: shots([
        ["发布与搜索列表", EXAMPLE_SHOTS.lostList],
        ["认领确认", EXAMPLE_SHOTS.lostClaim],
      ]),
    },
    {
      id: "example-b",
      name: "课程实验数据可视化小工具",
      role: "负责数据处理与图表开发",
      period: "2025 年 9 月 - 12 月（数字信号处理课程实验）",
      source: EXAMPLE_README_B,
      ...baseProject(),
      screenshots: shots([
        ["CSV 导入", EXAMPLE_SHOTS.csvImport],
        ["图表界面", EXAMPLE_SHOTS.chartView],
      ]),
    },
  ];
}
