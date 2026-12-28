import { SITE, withSubject } from "@888news/industry/site";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Link, useLoaderData, useNavigate, useRouteLoaderData } from "react-router";
import type { Route } from "./+types/item";
import type { loader as rootLoader } from "../root";
import type { SiteItemDetail } from "@888news/contracts/site";
import { loadOr404 } from "../lib/api.server";
import { breadcrumbLd, pageMeta, siteUrl, titled } from "../lib/seo";
import { fullDateTime, relativeTime } from "../lib/format";
import { markRead } from "../lib/local-state";
import { useI18n } from "../lib/i18n";
import { formatArticleSummary, renderMarkdown, renderTablesInHtml } from "../lib/markdown";
import { SelectedBadge } from "../components/ui/Badge";
import { ScoreLabel } from "../components/ui/Score";
import { PillTabs } from "../components/ui/Tabs";
import { ArticleLayout, RailSection } from "../components/ui/Page";
import { Menu, MenuItem } from "../components/ui/Menu";
import { StarButton } from "../features/feed/parts";
import { GroupSources } from "../features/feed/ReadingGroup";
import { StoryFollowups } from "../features/item/StoryFollowups";
import { MediaGallery } from "../features/item/MediaGallery";
import { QuotedPost } from "../features/item/QuotedPost";
import { TweetCard } from "../features/item/TweetCard";
import { IconArrowLeft, IconCopy, IconDownload, IconExternal, IconImage, IconMenu, IconShare, IconMessage } from "../components/icons";
import { Bot, Lightbulb, Search, MessageSquare, Mic } from "lucide-react";
import { useMermaid } from "../lib/use-mermaid";
import { openCompanion } from "../lib/companion-bus";
import { Comments } from "../components/comments/Comments";

const PosterSheet = lazy(() => import("../features/item/PosterSheet"));

export async function loader({ params, request }: Route.LoaderArgs) {
  const item = await loadOr404<SiteItemDetail>(`/api/site/items/${encodeURIComponent(params.id)}`, { request, signal: request.signal });
  return { item };
}


export function meta({ matches, loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: titled("內容不存在") }, { name: "robots", content: "noindex" }];
  const { item } = loaderData;
  return pageMeta({
    title: item.title,
    description: item.summary ?? undefined,
    path: `/items/${item.id}`,
    image: `/og/items/${item.id}.png`,
    type: "article",
    noindex: !item.indexable,
    matches,
    jsonLd: breadcrumbLd([
      { name: SITE.name, path: "/" },
      { name: item.selected ? "精選" : "全部動態", path: item.selected ? "/" : "/all" },
      { name: item.title, path: `/items/${item.id}` },
    ]),
  });
}

export function headers() {
  return { "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=120" };
}

/** A 2px accent line across the top that follows long bodies. */
function ReadingProgress() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  return <div ref={ref} aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-[2px] origin-left scale-x-0 bg-accent transition-transform duration-150 ease-out" />;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

async function shareOrCopy(item: Pick<SiteItemDetail, "id" | "title">): Promise<"shared" | "copied" | null> {
  const url = `${siteUrl()}/items/${item.id}`;
  try {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      await navigator.share({ title: item.title, url });
      return "shared";
    }
    await navigator.clipboard.writeText(`${item.title}\n${url}`);
    return "copied";
  } catch {
    return null;
  }
}

export default function ItemPage() {
  const { item } = useLoaderData<typeof loader>();
  const rootData = useRouteLoaderData<typeof rootLoader>("root");
  const askCompanionEnabled = rootData?.askCompanionEnabled ?? false;
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const hasTranslation = item.hasTranslation;
  const lang = item.bodyLanguage;
  const [posterRequested, setPosterRequested] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [stuck, setStuck] = useState(false);
  const [titleShown, setTitleShown] = useState(false);
  const stickyBarRef = useRef<HTMLDivElement>(null);
  const [headingEl, setHeadingEl] = useState<HTMLElement | null>(null);
  useEffect(() => markRead(item.id), [item.id]);
  useEffect(() => {
    const el = stickyBarRef.current;
    if (!el) return;
    if (typeof CSS !== "undefined" && CSS.supports("container-type", "scroll-state")) {
      setStuck(false);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setStuck(el.getClientRects().length > 0 && entry.intersectionRatio < 1 && entry.boundingClientRect.top <= 1);
      },
      { threshold: [1], rootMargin: "-1px 0px 0px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [item.id]);
  useEffect(() => {
    setTitleShown(false);
    if (!headingEl) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setTitleShown(entry.intersectionRatio < 1 && entry.boundingClientRect.top < 48);
      },
      { threshold: [0, 1], rootMargin: "-48px 0px 0px 0px" },
    );
    observer.observe(headingEl);
    return () => observer.disconnect();
  }, [headingEl, item.id]);
  useEffect(() => {
    if (!toast) return;
    const tTimer = setTimeout(() => setToast(null), 1600);
    return () => clearTimeout(tTimer);
  }, [toast]);
  const closePoster = useCallback(() => setPosterOpen(false), []);
  const openPoster = () => {
    setPosterRequested(true);
    setPosterOpen(true);
  };
  const share = async () => {
    const r = await shareOrCopy(item);
    if (r === "copied") setToast(t("item.link_copied"));
  };

  const rawBodyHtml = lang === "zh" ? (item.body?.zh ?? item.body?.original) : (item.body?.original ?? item.body?.zh);
  const bodyHtml = rawBodyHtml ? renderTablesInHtml(rawBodyHtml) : null;
  const bodyRef = useRef<HTMLDivElement>(null);
  useMermaid(bodyRef, [bodyHtml]);
  const bodyLabel = !item.body ? null : lang === "zh" && item.body.zhKind === "translation" ? t("item.body_translation") : lang === "original" && hasTranslation ? t("item.body_original") : t("item.body");
  const isX = item.channel === "x" && !!item.x;
  const publishedIso = item.publishedAt ?? item.discoveredAt;
  const summaryOnly = item.readingMode === "summary-only";
  const showOutline = item.outline.length >= 3;
  const originalLabel = isX ? t("item.view_on_x") : t("item.open_original");

  const related = item.relatedStories.filter((s) => s.publicId !== item.story?.publicId);
  const relatedItems = item.relatedItems ?? [];

  const back = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(item.selected ? "/" : "/all");
  };
  const backButton = (
    <button type="button" onClick={back} className="-ml-1.5 inline-flex h-8 items-center gap-1.5 rounded-full px-1.5 text-[14px] text-ink-2 transition-colors hover:text-ink lg:text-[13px] lg:text-ink-3">
      <IconArrowLeft size={16} /> {t("item.back")}
    </button>
  );
  const moreMenu = (
    <Menu label={t("item.more_actions")} trigger={<IconMenu size={17} />}>
      {(close) => (
        <>
          <MenuItem icon={<IconShare size={15} />} onSelect={() => { close(); void share(); }}>{t("item.share_link")}</MenuItem>
          <MenuItem icon={<IconImage size={15} />} onSelect={() => { close(); openPoster(); }}>{t("item.generate_poster")}</MenuItem>
          <MenuItem
            icon={<IconCopy size={15} />}
            onSelect={async () => {
              close();
              try {
                await navigator.clipboard.writeText(`${siteUrl()}/items/${item.id}`);
                setToast(t("item.link_copied"));
              } catch {
                // clipboard unavailable
              }
            }}
          >
            {t("item.copy_link")}
          </MenuItem>
          {item.markdownAvailable && (
            <MenuItem icon={<IconDownload size={15} />} href={`/items/${item.id}/markdown`} download onSelect={close}>
              {t("item.export_markdown")}
            </MenuItem>
          )}
          {askCompanionEnabled && (
            <MenuItem
              icon={<Bot size={15} className="text-accent" />}
              onSelect={() => {
                close();
                openCompanion({
                  title: item.title,
                  summary: item.summary || "",
                  url: item.links.original,
                  question: `請幫我深度分析《${item.title}》的核心要點與實際影響。`,
                });
              }}
            >
              伴隨 AI 提問
            </MenuItem>
          )}
        </>
      )}
    </Menu>
  );
  // Desktop actions head the right rail, one row as tall as 返回 at the head of the left one.
  const actions = (
    <div className="flex items-center gap-1">
      <a
        href={item.links.original}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 text-[12.5px] font-medium text-ink-2 whitespace-nowrap transition-colors hover:border-ink-4 hover:text-ink"
      >
        {originalLabel} <IconExternal size={13} />
      </a>
      <StarButton item={item} size={32} />
      {moreMenu}
    </div>
  );
  const verdict = (item.selected || item.score !== null) && (
    <div className="flex items-center gap-2">
      {item.selected && <SelectedBadge />}
      <ScoreLabel score={item.score} />
    </div>
  );

  const outline = showOutline && (
    <RailSection title={t("item.outline")}>
      <nav aria-label={t("item.outline")}>
        <ol className="-ml-px space-y-0.5 border-l border-line">
          {item.outline.map((o) => (
            <li key={o.id}>
              <a href={`#${o.id}`} className={`-ml-px block border-l border-transparent py-1 text-[12.5px] leading-snug text-ink-3 transition-colors hover:border-accent hover:text-ink ${o.level > 2 ? "pl-5" : "pl-3"}`}>
                {o.text}
              </a>
            </li>
          ))}
        </ol>
      </nav>
    </RailSection>
  );
  const notes = (
    <>
      {item.reason && !summaryOnly ? (
        <RailSection title={t("item.why_recommended")}>
          {verdict && <div className="mb-3">{verdict}</div>}
          <div
            className="prose prose-compact text-[13.5px] leading-[1.8] text-ink-2"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(item.reason, siteUrl()).html }}
          />
        </RailSection>
      ) : (
        verdict && <RailSection title={t("feed.ai_score")}>{verdict}</RailSection>
      )}
      {item.tags.length > 0 && (
        <RailSection title={t("item.tags")}>
          <div className="flex flex-wrap gap-1.5">
            {item.tags.slice(0, 8).map((tag) => (
              <Link key={tag} to={`/all?tag=${encodeURIComponent(tag)}`} className="chip">
                #{tag}
              </Link>
            ))}
          </div>
        </RailSection>
      )}
      {outline}
      {relatedItems.length > 0 && (
        <RailSection title={t("item.related_items")}>
          <ul className="divide-y divide-line-soft">
            {relatedItems.map((rel) => (
              <li key={rel.id} className="py-2.5 first:pt-0 last:pb-0">
                <Link
                  to={`/items/${rel.id}`}
                  prefetch="intent"
                  className="group block"
                >
                  <div className="line-clamp-2 text-[13px] font-medium leading-[1.45] text-ink-2 transition-colors group-hover:text-accent">
                    {rel.title}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] text-ink-4">
                    <span className="truncate max-w-[160px]">{rel.sourceName}</span>
                    <span>·</span>
                    <span suppressHydrationWarning>{relativeTime(rel.timelineAt, locale)}</span>
                    {rel.matchedTag && (
                      <>
                        <span>·</span>
                        <span className="text-ink-3">#{rel.matchedTag}</span>
                      </>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </RailSection>
      )}
    </>
  );

  return (
    <div className="mx-auto max-w-[var(--page-max-reading)] pb-8">
      {item.body && <ReadingProgress />}

      {/* Phones: a sticky bar with back, floating title on scroll, 收藏, the original, share and more. Desktop puts actions in the right rail. */}
      <div className="sticky top-0 z-30 -mx-4 flex h-12 items-center gap-1.5 border-b border-line-soft bg-bg/95 px-4 backdrop-blur lg:hidden">
        <div className="shrink-0">{backButton}</div>
        <div
          aria-hidden={!titleShown}
          className={`item-sticky-title min-w-0 flex-1 transition-[opacity,transform] duration-200 ease-out ${
            titleShown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-1 opacity-0"
          }`}
        >
          <span className="block truncate text-[14px] font-semibold text-ink" title={item.title}>
            {item.title}
          </span>
        </div>
        <StarButton item={item} size={32} />
        <a href={item.links.original} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1 px-1.5 text-[14px] text-ink-2 whitespace-nowrap">
          <IconExternal size={15} /> {originalLabel}
        </a>
        <button type="button" aria-label={t("item.share")} onClick={share} className="inline-flex size-8 items-center justify-center rounded-full text-ink-3 hover:text-ink">
          <IconShare size={17} />
        </button>
        {moreMenu}
      </div>

      {/* Two-column reading layout on desktop: article on the left, actions & notes in the right rail. */}
      <ArticleLayout
        right={
          <>
            {actions}
            {notes}
          </>
        }
      >
        <div className="item-sticky-parent">
          {/* Desktop: sticky reading header that reveals the article title once the main heading scrolls under it. */}
          <div
            ref={stickyBarRef}
            className={`item-sticky-container -mx-3 -mt-1.5 hidden lg:block ${stuck ? "is-stuck" : ""}`}
          >
            <div className="item-sticky-bar flex h-11 items-center gap-3 px-3">
              <div className="shrink-0">{backButton}</div>
              <div
                aria-hidden={!titleShown}
                className={`item-sticky-title flex min-w-0 flex-1 items-center gap-2.5 transition-[opacity,transform] duration-200 ease-out ${
                  titleShown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-1 opacity-0"
                }`}
              >
                <span className="h-3.5 w-px shrink-0 bg-line" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-ink" title={item.title}>
                  {item.title}
                </span>
              </div>
            </div>
          </div>
          <article className="pb-6 pt-6 lg:pt-2">
            <div ref={isX ? setHeadingEl : undefined} className="mb-4 flex flex-wrap items-center gap-2">
            <a
              href={item.links.original}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1 text-[13px] font-medium text-ink-2 shadow-2xs hover:border-accent hover:text-accent transition-colors"
              title={isX ? "在 X (Twitter) 檢視原始推文" : `前往 ${item.source.name} 閱讀原文`}
            >
              {item.source.iconUrl && !isX && (
                <img src={item.source.iconUrl} alt="" className="size-3.5 rounded-full object-cover shrink-0" />
              )}
              <span>{isX ? `𝕏 ${item.x!.authorName}` : item.source.name}</span>
              <span className="font-mono text-[12px] text-ink-4">({hostOf(item.links.original)})</span>
              <IconExternal size={11} className="shrink-0 text-ink-4 group-hover:text-accent" />
            </a>
            {item.author && !isX && <span className="text-[13px] text-ink-3">· {item.author}</span>}
            <span className="text-ink-4">·</span>
            <time dateTime={publishedIso} className="mono text-[12.5px] text-ink-3">{fullDateTime(publishedIso)}</time>
            <span className="text-[12px] text-ink-4" suppressHydrationWarning>· {relativeTime(publishedIso, locale)}</span>
            {item.selected && (
              <span className="ml-1 lg:hidden">
                <SelectedBadge />
              </span>
            )}
            {item.score !== null && (
              <span className="ml-1 lg:hidden">
                <ScoreLabel score={item.score} />
              </span>
            )}
          </div>
          {!isX && <h1 ref={setHeadingEl} className="text-[26px] font-bold leading-[1.38] tracking-[-0.01em] text-ink lg:text-[32px] lg:leading-[1.34] xl:text-[36px] xl:leading-[1.3]">{item.title}</h1>}
          {!isX && item.originalTitle && <p className="mt-2.5 text-[14px] leading-relaxed text-ink-4">{item.originalTitle}</p>}

          {item.summary && (
            <section className={isX ? "mt-4" : "mt-7 xl:mt-8"}>
              <div className="mb-2 text-[12px] font-semibold text-accent">{summaryOnly ? t("item.summary") : t("item.summary_lead")}</div>
              <div
                className="prose prose-summary"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(formatArticleSummary(item.summary), siteUrl()).html }}
              />
            </section>
          )}

          {/* AI Companion In-Page Action Card */}
          {askCompanionEnabled && (
          <div className="mt-6 rounded-2xl border border-accent/25 bg-accent/[0.03] p-4 sm:p-5 shadow-xs">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-contrast shadow-2xs">
                  <Bot size={17} />
                </div>
                <div>
                  <h2 className="text-[14.5px] font-bold text-ink">AI 伴隨問答</h2>
                </div>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-md bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                每日免費額度 · 支援自備金鑰
              </span>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-3">
              針對這篇報導有疑問？可直接點選快捷問題或向 AI 追問背景脈絡與技術細節：
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openCompanion({
                  title: item.title,
                  summary: item.summary || "",
                  url: item.links.original,
                  question: `請幫我總結《${item.title}》的 3 大核心結論與技術關鍵點。`,
                })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink-2 shadow-2xs hover:border-accent hover:text-accent transition-colors cursor-pointer"
              >
                <Lightbulb size={13} className="text-accent shrink-0" />
                <span>總結重點</span>
              </button>
              <button
                type="button"
                onClick={() => openCompanion({
                  title: item.title,
                  summary: item.summary || "",
                  url: item.links.original,
                  question: `針對《${item.title}》，有哪些深層技術原理、代幣成本或工程架構值得深入討論？`,
                })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink-2 shadow-2xs hover:border-accent hover:text-accent transition-colors cursor-pointer"
              >
                <Search size={13} className="text-accent shrink-0" />
                <span>深度剖析</span>
              </button>
              <button
                type="button"
                onClick={() => openCompanion({
                  title: item.title,
                  summary: item.summary || "",
                  url: item.links.original,
                })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-[12.5px] font-semibold text-accent-contrast shadow-2xs hover:opacity-90 active:scale-[0.98] transition-[opacity,transform] cursor-pointer"
              >
                <MessageSquare size={13} className="shrink-0" />
                <span>本篇發問</span>
              </button>
            </div>
          </div>
          )}

          {item.tags.includes("Podcast") && (
            <div className="mt-6 rounded-2xl border border-line-soft bg-surface p-5 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-2xl text-accent">
                    <Mic size={24} className="text-accent" />
                  </div>
                  <div>
                    <h2 className="text-[16px] font-bold text-ink">Podcast 專家音訊節目</h2>
                    <p className="text-[14px] text-ink-3">收錄於 888news Podcast 智庫專區，包含精華摘要與上市公司即時行情</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to="/podcast/recommend"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-[14px] font-semibold text-accent-contrast shadow-xs hover:opacity-90 transition-opacity"
                  >
                    前往 Podcast 智庫
                  </Link>
                </div>
              </div>
            </div>
          )}

          {item.reason && !summaryOnly && (
            <section className="mt-6 border-t border-line pt-4 lg:hidden">
              <div className="mb-1 text-[12px] font-semibold text-ink-3">{t("item.why_recommended")}</div>
              <div
                className="prose prose-compact text-[14.5px] leading-[1.75] text-ink-2"
                dangerouslySetInnerHTML={{ __html: renderMarkdown(item.reason, siteUrl()).html }}
              />
            </section>
          )}

          {item.group && item.group.reportCount > 1 && (
            <div className="mt-5">
              <GroupSources group={item.group} parentId={item.id} />
            </div>
          )}

          {/* Non-X article without embedded fulltext: prominent "Read Original" card */}
          {!item.body && !isX && (
            <div className="mt-8 rounded-2xl border border-line bg-raised p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center rounded-md bg-accent/10 px-2.5 py-0.5 text-[12px] font-semibold text-accent">
                      信源出處
                    </span>
                    <span className="text-[13px] text-ink-4 font-mono">{hostOf(item.links.original)}</span>
                  </div>
                  <h2 className="text-[17px] sm:text-[18px] font-bold text-ink leading-snug">
                    {item.originalTitle || item.title}
                  </h2>
                  <p className="text-[14.5px] text-ink-3 leading-relaxed">
                    本文為 888news 精選之重點導讀。若需閱讀作者完整原文、技術細節與官方討論，請前往原始網站。
                  </p>
                </div>
                <a
                  href={item.links.original}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-[14.5px] font-semibold text-accent-contrast shadow-sm hover:opacity-90 active:scale-[0.98] transition-[opacity,transform]"
                >
                  <span>{originalLabel}</span>
                  <IconExternal size={15} />
                </a>
              </div>
            </div>
          )}

          {/* Dedicated Tweet presentation for X posts */}
          {isX && (
            <TweetCard item={item} bodyHtml={bodyHtml} lang={lang} />
          )}

          {/* Standard Article Body for non-X long-form articles */}
          {!isX && item.body && bodyHtml && (
            <section className="mt-9 border-t border-line pt-4 xl:mt-10">
              <div className="mb-6 flex items-center justify-between gap-3">
                <span className="text-[12px] text-ink-4">{bodyLabel}</span>
                {hasTranslation && (
                  <PillTabs
                    size="xs"
                    layoutId="item-body-lang"
                    label={t("item.body_lang")}
                    active={lang}
                    items={[
                      { key: "zh", label: t("item.lang_zh"), prefetch: "intent", replace: true, to: `/items/${item.id}` },
                      { key: "original", label: t("item.lang_original"), prefetch: "intent", replace: true, to: `/items/${item.id}/original` },
                    ]}
                  />
                )}
              </div>
              {hasTranslation && lang === "zh" && !item.body.complete && (
                <p className="mb-5 rounded-control bg-bg-sunk px-3 py-2 text-[13px] text-ink-3">{t("item.body_incomplete")}</p>
              )}
              <div ref={bodyRef} className="prose" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
            </section>
          )}

          {/* Prominent Footer Source Attribution (shown after full body or X post; summary-only articles already have the source card above) */}
          {(item.body || isX) && (
            <div className="mt-10 pt-5 border-t border-line flex flex-wrap items-center justify-between gap-4">
              <div className="text-[14px] text-ink-3">
                {t("item.source_attribution")}{" "}
                <a href={item.links.original} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink hover:text-accent underline underline-offset-4 decoration-line">
                  {isX ? item.x!.authorName : item.source.name}
                </a>
                <span className="text-ink-4"> ({hostOf(item.links.original)})</span>
              </div>
              <a
                href={item.links.original}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-[13.5px] font-medium text-ink-2 hover:border-accent hover:text-accent shadow-2xs transition-colors"
              >
                <span>{originalLabel}</span>
                <IconExternal size={14} />
              </a>
            </div>
          )}

          {item.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5 lg:hidden">
              {item.tags.slice(0, 6).map((tName) => (
                <Link key={tName} to={`/all?tag=${encodeURIComponent(tName)}`} className="chip">
                  #{tName}
                </Link>
              ))}
            </div>
          )}

          {item.story && <StoryFollowups story={item.story} currentId={item.id} />}

          {related.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-2 text-[14px] font-semibold text-ink">{t("item.related_stories")}</h2>
              <ul className="divide-y divide-line-soft">
                {related.map((s) => (
                  <li key={s.publicId}>
                    <Link to={`/story/${s.publicId}`} className="block py-2.5 text-[14px] text-ink-2 hover:text-accent">
                      {s.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {relatedItems.length > 0 && (
            <section className="mt-8 border-t border-line pt-6 lg:hidden">
              <h2 className="mb-2 text-[14px] font-semibold text-ink">{t("item.related_items")}</h2>
              <ul className="divide-y divide-line-soft">
                {relatedItems.map((rel) => (
                  <li key={rel.id}>
                    <Link to={`/items/${rel.id}`} prefetch="intent" className="group block py-2.5">
                      <div className="line-clamp-2 text-[14px] font-medium leading-snug text-ink-2 group-hover:text-accent">
                        {rel.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[12px] text-ink-4">
                        <span>{rel.sourceName}</span>
                        <span>·</span>
                        <span suppressHydrationWarning>{relativeTime(rel.timelineAt, locale)}</span>
                        {rel.matchedTag && (
                          <>
                            <span>·</span>
                            <span className="text-ink-3">#{rel.matchedTag}</span>
                          </>
                        )}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Reader Discussion / Comments Section */}
          <section className="mt-12 border-t border-line pt-8">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex size-7 items-center justify-center rounded-lg bg-accent/10 text-accent">
                  <IconMessage size={16} />
                </div>
                <h2 className="text-[17px] font-bold text-ink">讀者討論</h2>
              </div>
              <span className="text-[12px] text-ink-4">
                理性交流 · 即時討論
              </span>
            </div>
            <Comments
              slug={`news-${item.id}`}
              title={item.title}
              url={`${siteUrl()}/items/${item.id}`}
              published={publishedIso}
            />
          </section>
          </article>
        </div>
      </ArticleLayout>

      {posterRequested && (
        <Suspense fallback={null}>
          <PosterSheet id={item.id} title={item.title} open={posterOpen} onClose={closePoster} />
        </Suspense>
      )}
      {toast && (
        <div role="status" className="fixed bottom-[calc(80px+env(safe-area-inset-bottom))] left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-[13px] text-bg shadow-[var(--shadow-pop)] lg:bottom-8">
          {toast}
        </div>
      )}
    </div>
  );
}
