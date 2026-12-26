import { useMemo, useState } from "react";
import { Link, useLoaderData } from "react-router";
import { apiGet } from "../lib/api.server";
import { useI18n, type TranslationKey } from "../lib/i18n";
import { pageMeta } from "../lib/seo";
import { PillTabs } from "../components/ui/Tabs";
import { EmptyState } from "../components/ui/Page";
import { IconClose, IconSearch } from "../components/icons";
import { useImeInputProps } from "../lib/ime";

interface TopicSummary {
  slug: string;
  name: string;
  group: "company" | "field" | "genre";
  definition: string;
  total: number;
  recent: number;
  indexable: boolean;
  latestAt: string | null;
}

type TopicSort = "hot" | "total" | "curated";

export async function loader({ request }: { request: Request }) {
  return apiGet<{ topics: TopicSummary[] }>("/api/site/topics", { request, signal: request.signal });
}

export function meta({ matches }: { matches?: unknown }) {
  return pageMeta({
    title: "主題",
    description: "按公司與模型、技術方向、內容形態聚合的技術與產業主題頁：涵蓋 Apple、Amazon、台積電、RAG、AI 搜尋、資訊安全、系統架構與開源生態等方向。",
    path: "/topics",
    image: "/og/pages/topics.png",
    matches,
  });
}

export function headers() {
  return { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600" };
}

const GROUPS = ["company", "field", "genre"] as const;

export default function TopicsPage() {
  const { topics } = useLoaderData<typeof loader>();
  const { locale, t } = useI18n();
  const [sort, setSort] = useState<TopicSort>("hot");
  const [query, setQuery] = useState("");
  const imeInputProps = useImeInputProps();

  const hasPopulatedTopics = useMemo(() => topics.some((item) => item.total >= 5), [topics]);
  const normalizedQuery = query.trim().toLowerCase();

  // Hide sparse (< 5 items) topics from the default directory when the site already has populated topics,
  // while still keeping them discoverable via search or direct /topics/:slug URLs.
  const visibleTopics = useMemo(() => {
    const base = topics.filter((item) => {
      if (normalizedQuery) {
        return (
          item.name.toLowerCase().includes(normalizedQuery) ||
          item.definition.toLowerCase().includes(normalizedQuery) ||
          item.slug.toLowerCase().includes(normalizedQuery)
        );
      }
      return hasPopulatedTopics ? item.total >= 5 : true;
    });

    if (sort === "curated") return base;
    return [...base].sort((a, b) => {
      if (sort === "hot") {
        return b.recent - a.recent || b.total - a.total;
      }
      return b.total - a.total || b.recent - a.recent;
    });
  }, [topics, normalizedQuery, hasPopulatedTopics, sort]);

  const grouped = useMemo(
    () =>
      GROUPS.map((key) => ({
        key,
        name: t(`topics.group.${key}.name` as TranslationKey),
        blurb: t(`topics.group.${key}.blurb` as TranslationKey),
        items: visibleTopics.filter((item) => item.group === key),
      })).filter((g) => g.items.length > 0),
    [visibleTopics, t]
  );

  const numLocale = locale === "en" ? "en-US" : locale === "zh-CN" ? "zh-CN" : "zh-TW";

  return (
    <div className="pb-10">
      <header className="pb-2 pt-5 lg:pt-0">
        <div className="lg:hidden">
          <h1 className="text-[22px] font-bold leading-[1.3] text-ink">{t("topics.heading")}</h1>
          <p className="mt-1 text-[13px] leading-relaxed text-ink-3">
            {t("topics.subtitle", { count: visibleTopics.length })}
          </p>
        </div>
        <h1 className="sr-only lg:not-sr-only lg:sr-only">{t("topics.heading")}</h1>

        {/* Controls: group jump links + total count on left, sort mode + quick filter on right */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 lg:mt-0">
          <div className="flex flex-wrap items-center gap-2">
            {grouped.map((g) => (
              <a
                key={g.key}
                href={`#topics-${g.key}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[12.5px] font-medium text-ink-2 transition-colors hover:border-accent hover:text-accent"
              >
                <span>{g.name}</span>
                <span className="num text-[11px] text-ink-4">{g.items.length}</span>
              </a>
            ))}
            <span className="hidden pl-1 text-[12.5px] text-ink-4 lg:inline">
              {t("topics.subtitle", { count: visibleTopics.length })}
            </span>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
            <PillTabs
              size="xs"
              layoutId="topics-sort"
              label={t("topics.sort_label")}
              active={sort}
              onSelect={(k) => setSort(k as TopicSort)}
              items={[
                { key: "hot", label: t("topics.sort_hot") },
                { key: "total", label: t("topics.sort_total") },
                { key: "curated", label: t("topics.sort_curated") },
              ]}
            />
            <div className="relative flex-1 sm:w-52 sm:flex-none">
              <label htmlFor="topics-filter" className="sr-only">
                {t("topics.filter_placeholder")}
              </label>
              <IconSearch size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-4" />
              <input
                id="topics-filter"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("topics.filter_placeholder")}
                {...imeInputProps}
                className="h-8 w-full rounded-full bg-bg-sunk pl-8 pr-8 text-[13px] text-ink outline-none ring-1 ring-inset ring-line-soft transition-[background-color,box-shadow] placeholder:text-ink-4 hover:ring-line-strong focus:bg-surface focus:ring-accent"
              />
              {query && (
                <button
                  type="button"
                  aria-label={t("topics.filter_clear")}
                  onClick={() => setQuery("")}
                  className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-ink-4 hover:text-ink"
                >
                  <IconClose size={13} />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {grouped.length === 0 ? (
        <div className="mt-6 lg:card">
          <EmptyState
            title={t("topics.empty_filter", { query: query.trim() })}
            action={
              <button
                type="button"
                onClick={() => setQuery("")}
                className="text-[13px] font-medium text-accent hover:underline cursor-pointer"
              >
                {t("topics.reset_filter")}
              </button>
            }
          />
        </div>
      ) : (
        grouped.map((g) => (
          <section key={g.key} aria-labelledby={`topics-${g.key}`} className="scroll-mt-4 pt-8">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <h2 id={`topics-${g.key}`} className="text-[15px] font-bold text-ink">
                {g.name}
              </h2>
              <p className="text-[12px] text-ink-4">{g.blurb}</p>
            </div>
            <ul className="mt-3.5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {g.items.map((item) => (
                <li key={item.slug}>
                  <Link
                    to={`/topics/${item.slug}`}
                    prefetch="intent"
                    aria-label={`${item.name} — ${t("topics.view_count", { count: item.total })}`}
                    className="card card-hover group flex h-full flex-col px-5 py-[18px]"
                  >
                    <span className="text-[15px] font-bold text-ink transition-colors group-hover:text-accent">{item.name}</span>
                    <span className="mt-1.5 line-clamp-2 flex-1 text-[12.5px] leading-[1.7] text-ink-3">{item.definition}</span>
                    <span className="mt-3 flex items-center justify-between gap-2">
                      <span className="mono text-[11.5px] text-accent">
                        {t("topics.view_count", { count: item.total.toLocaleString(numLocale) })}{" "}
                        <span className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">→</span>
                      </span>
                      {item.recent > 0 && (
                        <span
                          className={`num shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                            item.recent >= 100 ? "bg-accent-soft text-accent" : "bg-bg-sunk text-ink-3"
                          }`}
                        >
                          {t("topics.recent_count", { count: item.recent.toLocaleString(numLocale) })}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
