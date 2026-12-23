import { SITE, withSubject } from "@888news/industry/site";
import { Link, useLoaderData, useNavigation, useSearchParams } from "react-router";
import type { Route } from "./+types/all";
import type { PoolResponse } from "@888news/contracts/site";
import { isCategoryKey, isChannelKey } from "@888news/contracts/taxonomy";
import { loadOr404, queryString } from "../lib/api.server";
import { listPath, pageMeta } from "../lib/seo";
import { CategoryTabs, SearchField } from "../features/feed/Filters";
import { PillTabs } from "../components/ui/Tabs";
import { DayList, Pagination } from "../features/feed/DayList";
import { EmptyState } from "../components/ui/Page";
import { RingMark } from "../components/Logo";

import { useI18n } from "../lib/i18n";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const channelParam = url.searchParams.get("channel") ?? "all";
  const categoryParam = url.searchParams.get("category");
  const channel = isChannelKey(channelParam) ? channelParam : "all";
  const category = categoryParam && isCategoryKey(categoryParam) ? categoryParam : null;
  const tag = url.searchParams.get("tag")?.trim() || null;
  const topic = url.searchParams.get("topic")?.trim() || null;
  const q = url.searchParams.get("q")?.trim().slice(0, 200) || null;
  const tab = url.searchParams.get("tab") === "relevance" ? "relevance" : null;
  // Legacy deep-paging parameters (deep, anchorAt) still open a normal page.
  const page = Math.min(Math.max(Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1, 1), 50);
  const data = await loadOr404<PoolResponse>(
    `/api/site/pool${queryString({ channel: channel === "all" ? null : channel, category, tag, topic, q, tab, page: page > 1 ? page : null })}`,
    { request, signal: request.signal, busyRedirect: "/all/search-busy" },
  );
  return { data };
}


export function meta({ matches, loaderData }: Route.MetaArgs) {
  const f = loaderData?.data.filters;
  const q = f?.q;
  const page = loaderData?.data.page ?? 1;
  return pageMeta({
    title: q ? `搜尋：${q}` : "全部動態",
    matches,
    description: `${SITE.name} 收錄的全部動態，可按類別與標籤篩選，支援中英文搜尋。`,
    path: listPath("/all", { channel: f && f.channel !== "all" ? f.channel : null, category: f?.category, tag: f?.tag, topic: f?.topic, q, tab: f?.tab === "relevance" ? "relevance" : null, page: page > 1 ? page : null }),
    noindex: !!q,
  });
}

export function headers() {
  return { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=30" };
}

function pageHref(params: URLSearchParams, page: number) {
  const sp = new URLSearchParams(params);
  sp.delete("deep");
  sp.delete("anchorAt");
  sp.delete("search");
  if (page <= 1) sp.delete("page");
  else sp.set("page", String(page));
  const s = sp.toString();
  return s ? `/all?${s}` : "/all";
}

export default function AllPage() {
  const { data } = useLoaderData<typeof loader>();
  const { locale, t } = useI18n();
  const [params] = useSearchParams();
  const navigation = useNavigation();
  const f = data.filters;
  const busy = navigation.state === "loading" && navigation.location?.pathname === "/all";
  const keep = { channel: f.channel === "all" ? null : f.channel, category: f.category, tag: f.tag, topic: f.topic ?? null };
  const searchTabHref = (tab: "time" | "relevance") => {
    const sp = new URLSearchParams(params);
    sp.delete("page");
    if (tab === "relevance") sp.set("tab", "relevance");
    else sp.delete("tab");
    return `/all?${sp}`;
  };
  const title = f.q ? `搜尋“${f.q}”` : f.tag ? `#${f.tag}` : null;
  const updated = new Date(data.freshness).toLocaleTimeString(locale === "en" ? "en-US" : locale === "zh-CN" ? "zh-CN" : "zh-TW", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Taipei" });

  return (
    <div className="pb-6">
      {/* Desktop: compact filter + search bar on default view; show heading only when searching or viewing a #tag. */}
      <div className="hidden lg:block">
        {title ? (
          <>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h1 className="text-[20px] font-semibold leading-[1.3] text-ink">{title}</h1>
              <a
                href="/feed/all.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[12.5px] font-medium text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
                title="訂閱全部動態 RSS"
              >
                <span className="size-2 rounded-full bg-amber" />
                RSS 訂閱
              </a>
            </div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
              <CategoryTabs base="/all" category={f.category} channel={f.channel} layoutId="all-cat-desk" className="min-w-0" />
              <SearchField variant="track" defaultValue={f.q ?? ""} keep={keep} />
            </div>
          </>
        ) : (
          <>
            <h1 className="sr-only">{t("nav.all")}</h1>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
              <CategoryTabs base="/all" category={f.category} channel={f.channel} layoutId="all-cat-desk" className="min-w-0" />
              <div className="flex items-center gap-2">
                <SearchField variant="track" defaultValue={f.q ?? ""} keep={keep} />
                <a
                  href="/feed/all.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 text-[12.5px] font-medium text-ink-3 transition-colors hover:border-line-strong hover:text-ink"
                  title="訂閱全部動態 RSS"
                >
                  <span className="size-2 rounded-full bg-amber" />
                  RSS
                </a>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Phones: title with today's count, the search bar, then the same filter row as 精選. */}
      <div className="lg:hidden">
        <div className="flex items-baseline justify-between pb-3 pt-5">
          <div className="flex items-center gap-2">
            <h1 className="text-[22px] font-bold text-ink">{title ?? t("nav.all")}</h1>
            <a
              href="/feed/all.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-4 hover:text-ink"
            >
              RSS
            </a>
          </div>
          {!f.q && (
            <span className="text-[12.5px] text-ink-4">
              今日 <span className="num">{data.todayCount}</span> 則
            </span>
          )}
        </div>
        <SearchField variant="bar" defaultValue={f.q ?? ""} keep={keep} autoFocus={params.get("search") === "1"} />
        <div className="-mx-4 mt-3 border-b border-line-soft px-4 pb-3">
          <CategoryTabs base="/all" category={f.category} channel={f.channel} layoutId="all-cat-mobile" size="sm" className="min-w-0" />
        </div>
      </div>

      {f.q && (
        <div className="mb-3 mt-3 flex flex-wrap items-center justify-between gap-2 lg:mt-0">
          <PillTabs
            size="xs"
            layoutId="all-search-sort"
            label="搜尋排序"
            active={f.tab}
            items={(["time", "relevance"] as const).map((t) => ({ key: t, label: t === "time" ? "最新（標題與摘要）" : "全文相關", to: searchTabHref(t) }))}
          />
          <span className="text-[12px] text-ink-4">
            找到 <span className="num">{data.total >= 2000 ? "2000+" : data.total}</span> 則 · 更新於 <span className="num">{updated}</span>
          </span>
        </div>
      )}

      <div className={`transition-opacity duration-200 ${busy ? "opacity-50" : ""}`}>
        {data.items.length === 0 ? (
          <div className="mt-2 lg:card">
            <EmptyState
              title="沒有找到相關內容"
              action={
                f.q && f.tab === "time" ? (
                  <Link to={searchTabHref("relevance")} className="text-[13px] font-medium text-accent hover:underline">
                    試試「全文相關」，連正文一起搜尋
                  </Link>
                ) : undefined
              }
            >
              {f.q ? "換個說法，或者去掉篩選再試。" : "這個篩選下暫時沒有內容。"}
            </EmptyState>
          </div>
        ) : (
          <DayList items={data.items} todayCount={f.q ? null : data.todayCount} showTags />
        )}
      </div>
      <Pagination page={data.page} pageCount={data.pageCount} href={(p) => pageHref(params, p)} />
      {data.page >= 50 && <p className="mt-4 text-center text-[12px] text-ink-4">最多提供 50 頁，更早的內容請使用搜尋或主題頁。</p>}
    </div>
  );
}

export function SearchBusy() {
  return (
    <div className="mx-auto max-w-sm py-24 text-center">
      <RingMark className="mx-auto mb-5 size-10 text-accent" spinning />
      <h1 className="text-[20px] font-bold text-ink">搜尋有點忙</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-ink-3">現在搜尋的人比較多，請稍等幾秒再試。列表瀏覽不受影響。</p>
      <div className="mt-6 flex justify-center gap-2.5">
        <Link to="/all" className="inline-flex h-9 items-center rounded-full bg-accent px-4 text-[13.5px] font-medium text-accent-contrast hover:bg-accent-ink">瀏覽全部動態</Link>
        <Link to="/" className="inline-flex h-9 items-center rounded-full border border-line-strong bg-surface px-4 text-[13.5px] text-ink-2 hover:border-ink-4">回到精選</Link>
      </div>
    </div>
  );
}
