import { Link, Outlet } from "react-router";
import { BoardTabs } from "../features/leaderboard/BoardTabs";
import { IconArrowUpRight, IconInfo } from "../components/icons";
import { PhoneBar } from "../components/shell/PhoneBar";
import type { Screen } from "../components/shell/screens";
import { edgeTtl } from "../lib/api.server";

export const handle: Screen = { tab: "leaderboard", name: "模型榜" };

export function headers() {
  return edgeTtl(300);
}

/** Shared frame for the overall and category boards; only the board below it changes. */
export default function LeaderboardFrame() {
  const chip = "inline-flex h-8 items-center gap-1 rounded-full border border-line-strong bg-surface px-3.5 text-[12.5px] text-ink-2 transition-colors hover:border-ink-4 hover:text-ink";
  return (
    <div className="pb-10">
      <PhoneBar
        title="模型榜"
        large
        actions={
          <Link viewTransition to="/leaderboard/rules" className="flex h-11 items-center gap-1 px-3 text-[14px] text-accent active:opacity-50">
            <IconInfo size={17} /> 怎麼算
          </Link>
        }
      />
      <h1 className="sr-only">模型評測排行榜</h1>
      <div className="bleed flex flex-wrap items-center justify-between gap-3 lg:mx-0 lg:px-0">
        <BoardTabs />
        <div className="hidden items-center gap-2 lg:flex">
          <Link viewTransition prefetch="intent" to="/leaderboard/sources" className={chip}>
            評測來源 <IconArrowUpRight size={13} />
          </Link>
          <Link viewTransition prefetch="intent" to="/leaderboard/rules" className={chip}>
            排序怎麼算 <IconArrowUpRight size={13} />
          </Link>
        </div>
      </div>
      <Outlet />
    </div>
  );
}
