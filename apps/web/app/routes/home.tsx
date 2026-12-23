import { SITE, withSubject } from "@888news/industry/site";
import { data as withHeaders, redirect, useLoaderData } from "react-router";
import type { Route } from "./+types/home";
import type { TimelineResponse } from "@888news/contracts/site";
import { isCategoryKey, isChannelKey } from "@888news/contracts/taxonomy";
import { loadOr404, queryString, releaseBoundCache } from "../lib/api.server";
import { listPath, organizationLd, pageMeta } from "../lib/seo";
import { Wordmark } from "../components/Logo";
import { Timeline } from "../features/feed/Timeline";
import { HotTopics } from "../features/feed/HotTopics";
import { CategoryTabs, SearchField, SearchIconLink } from "../features/feed/Filters";
import { beijingDate, beijingWeekday } from "../lib/format";
import { useI18n } from "../lib/i18n";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const q = url.searchParams.get("q");
  // Search lives on /all; keep the parameters so old links still land on results.
  if (q && q.trim()) throw redirect(`/all${url.search}`);
  const channelParam = url.searchParams.get("channel") ?? "all";
  const categoryParam = url.searchParams.get("category");
  const channel = isChannelKey(channelParam) ? channelParam : "all";
  const category = categoryParam && isCategoryKey(categoryParam) ? categoryParam : null;
  const tag = url.searchParams.get("tag")?.trim() || null;
  const topic = url.searchParams.get("topic")?.trim() || null;
  const upstream = new Headers();
  const data = await loadOr404<TimelineResponse>(
    `/api/site/timeline${queryString({ channel: channel === "all" ? null : channel, category, tag, topic })}`,
    { request, responseHeaders: upstream, signal: request.signal }
  );
  return withHeaders({ data, filters: { channel, category, tag, topic } }, { headers: releaseBoundCache(data.refreshAt, 60, Date.now(), upstream) });
}

export function meta({ matches, loaderData }: Route.MetaArgs) {
  const f = loaderData?.filters;
  const path = listPath("/", { channel: f && f.channel !== "all" ? f.channel : null, category: f?.category, tag: f?.tag, topic: f?.topic });
  return pageMeta({ path, matches, jsonLd: path === "/" ? organizationLd() : undefined });
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

function TodayLabel() {
  const { locale } = useI18n();
  const today = beijingDate(Date.now());
  const [, m, d] = today.split("-").map(Number) as [number, number, number];

  if (locale === "en") {
    const formatted = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    return (
      <span className="text-[12.5px] text-ink-4" suppressHydrationWarning>
        {formatted}
      </span>
    );
  }

  const weekdayLabel = beijingWeekday(today).replace("星期", locale === "zh-TW" ? "週" : "周");
  return (
    <span className="text-[12.5px] text-ink-4" suppressHydrationWarning>
      {m}月{d}日 · {weekdayLabel}
    </span>
  );
}

export default function Home() {
  const { data, filters } = useLoaderData<typeof loader>();
  const { t } = useI18n();
  const title = filters.tag ? `#${filters.tag}` : t("nav.featured");

  return (
    <div className="pb-6">
      {/* Phones: brand bar, today's hot topics, then the feed under "最新精選". */}
      <div className="flex h-14 items-center justify-between lg:hidden">
        <Wordmark size={32} />
        <TodayLabel />
      </div>
      <div className="hidden lg:block">
        {filters.tag ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
            <h1 className="text-[20px] font-semibold leading-[1.3] text-ink">{title}</h1>
            <SearchField variant="track" keep={{ channel: filters.channel === "all" ? null : filters.channel, category: filters.category, tag: filters.tag, topic: filters.topic }} />
          </div>
        ) : (
          <>
            <h1 className="sr-only">{title}</h1>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
              <CategoryTabs base="/" category={filters.category} channel={filters.channel} layoutId="home-cat-desk" className="min-w-0" />
              <SearchField variant="track" keep={{ channel: filters.channel === "all" ? null : filters.channel, category: filters.category, tag: filters.tag, topic: filters.topic }} />
            </div>
          </>
        )}
      </div>

      {data.hot && <HotTopics entries={data.hot} />}

      <h2 className="mt-6 text-[20px] font-bold text-ink lg:hidden">{filters.tag ? title : t("nav.featured")}</h2>
      <div className="-mx-4 mt-3 flex items-center gap-2 pl-4 pr-2 lg:hidden">
        <CategoryTabs base="/" category={filters.category} channel={filters.channel} layoutId="home-cat-mobile" size="sm" className="min-w-0 flex-1" />
        <SearchIconLink />
      </div>

      <Timeline initial={data} filters={data.filters} />
    </div>
  );
}
