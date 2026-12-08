import { EXAMPLE_SHOTS } from "../data/exampleShots";
import { GhostButton, PrimaryButton } from "./common";

const FLOW = ["01 导入", "02 拆解", "03 故事", "04 作品集", "05 针对岗位"];

export function HomePage({
  onDemo,
  onImport,
}: {
  onDemo: () => void;
  onImport: () => void;
}) {
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-10 py-10 lg:grid-cols-[1fr_1fr] sm:py-14">
      <div className="lg:sticky lg:top-10">
        <h1 className="text-balance text-[30px] leading-[1.35] font-bold tracking-tight text-ink sm:text-[38px]">
          把已有项目，整理成<span className="whitespace-nowrap">能投递的</span>故事和作品集
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-7 text-ink2">
          课设、实践、自己写的小工具，都值得被讲清楚。<span className="whitespace-nowrap">粘贴</span>{" "}
          README，几分钟得到完整的
          <span className="whitespace-nowrap">项目故事</span>、可转发的
          <span className="whitespace-nowrap">作品集</span>
          ，以及针对具体岗位的<span className="whitespace-nowrap">简历条目</span>和面试预演题。
        </p>

        <p className="mt-6 text-[13px] tracking-wide text-ink2">
          {FLOW.map((f, i) => (
            <span key={f}>
              {i > 0 && <span className="mx-1.5 text-ink/30">—</span>}
              <span className="whitespace-nowrap">{f}</span>
            </span>
          ))}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <PrimaryButton onClick={onDemo} className="w-full px-8 py-3.5 text-base sm:w-auto">
            用示例走一遍
          </PrimaryButton>
          <GhostButton onClick={onImport} className="w-full py-3 text-[15px] sm:w-auto">
            导入我的项目
          </GhostButton>
        </div>

        <p className="mt-10 max-w-xl text-xs leading-6 text-ink2">
          全程在浏览器本地完成：抽取和生成都是本地规则，不上传文件、不需要
          <span className="whitespace-nowrap">账号和 API Key</span>。进度自动保存在本机，随时可以重新开始。
        </p>
      </div>

      <div
        aria-hidden="true"
        className="w-full max-w-md rounded-xl border border-rule bg-white p-5 shadow-sm sm:max-w-none"
      >
        <p className="text-lg font-bold tracking-tight text-ink">项目作品集</p>
        <p className="mt-0.5 text-xs text-ink2">共 2 个项目 · 作品展示</p>
        <div className="mt-4 rounded-lg border border-rule bg-white p-3">
          <div className="grid grid-cols-2 gap-2.5">
            <img
              src={EXAMPLE_SHOTS.lostList}
              alt=""
              className="aspect-[4/3] w-full rounded-[6px] border border-rule object-cover"
            />
            <img
              src={EXAMPLE_SHOTS.lostClaim}
              alt=""
              className="aspect-[4/3] w-full rounded-[6px] border border-rule object-cover"
            />
          </div>
          <p className="mt-3 text-[15px] font-semibold text-ink">校园失物招领平台</p>
          <p className="mt-0.5 text-xs text-ink2">独立开发者 · 2025 年 3 月 - 6 月</p>
          <p className="mt-2 text-[13px] leading-6 text-ink2">
            <b className="mr-2 font-semibold text-ink">问题</b>
            失物信息散落在班级群和公告栏里，捡到的人和丢失的人很难对上。
          </p>
          <p className="mt-1 text-[13px] leading-6 text-ink2">
            <b className="mr-2 font-semibold text-ink">结果</b>
            试用两周，60 多名同学访问，帮助找回 20 多件失物。
          </p>
        </div>
      </div>
    </div>
  );
}
