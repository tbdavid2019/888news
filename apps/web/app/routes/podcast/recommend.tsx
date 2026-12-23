import { useState } from "react";
import { Link, useLoaderData, useSearchParams } from "react-router";
import { apiGet } from "../../lib/api.server";
import { pageMeta } from "../../lib/seo";
import { SITE } from "@888news/industry/site";
import type { PodcastEpisodeItem } from "@888news/backend/publication/podcast";
import { PodcastEntityRibbon } from "../../components/podcast-entity-ribbon";
import { PodcastEpisodeCard } from "../../components/podcast-episode-card";
import { PodcastPlayerBar } from "../../components/podcast-player-bar";
import { PillTabs } from "../../components/ui/Tabs";

interface LoaderData {
  total: number;
  episodes: PodcastEpisodeItem[];
  tickers: Array<{ entityId: string; name: string; ticker: string; price: number; changePercent: number }>;
}

export async function loader({ request }: { request: Request }): Promise<LoaderData> {
  const url = new URL(request.url);
  const entity = url.searchParams.get("entity") || "";
  const ticker = url.searchParams.get("ticker") || "";

  const query = new URLSearchParams();
  if (entity) query.set("entity", entity);
  if (ticker) query.set("ticker", ticker);
  query.set("limit", "36");

  const [episodesData, tickersData] = await Promise.all([
    apiGet<{ total: number; episodes: PodcastEpisodeItem[] }>(
      `/api/site/podcast/recommend?${query.toString()}`,
      { request, signal: request.signal }
    ).catch(() => ({ total: 0, episodes: [] })),
    apiGet<{ tickers: Array<{ entityId: string; name: string; ticker: string; price: number; changePercent: number }> }>(
      "/api/site/podcast/tickers",
      { request, signal: request.signal }
    ).catch(() => ({ tickers: [] })),
  ]);

  return {
    total: episodesData.total,
    episodes: episodesData.episodes,
    tickers: tickersData.tickers,
  };
}

export function meta({ matches }: { matches?: unknown }) {
  return pageMeta({
    title: "推薦 Podcast 單集",
    matches,
    description: `精選全球頂級科技、趨勢與商業 Podcast 單集，深度精華摘要與即時商業行情聯動。`,
    path: "/podcast/recommend",
  });
}

export function headers() {
  return { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=120" };
}

export default function PodcastRecommendPage() {
  const { total, episodes, tickers } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentEntity = searchParams.get("entity");
  const [activeEpisode, setActiveEpisode] = useState<PodcastEpisodeItem | null>(null);

  const handleSelectEntity = (entityId: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!entityId) {
      next.delete("entity");
    } else {
      next.set("entity", entityId);
    }
    setSearchParams(next);
  };

  const ribbonEntities = tickers.map((t) => ({ id: t.entityId, name: t.name }));

  return (
    <div className="pb-10 pt-4 lg:pt-0">
      {/* Compact Header & Mode Switch */}
      <div className="pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold tracking-tight text-ink lg:hidden">
              Podcast 智庫推薦
            </h1>
            <h1 className="sr-only">Podcast 智庫推薦</h1>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-3 lg:mt-0">
              收錄全球頂級科技、趨勢與商業頻道，深度精華摘要與上市公司即時行情聯動
            </p>
          </div>

          <PillTabs
            layoutId="podcast-mode"
            label="Podcast 檢視"
            active="recommend"
            size="sm"
            className="shrink-0"
            items={[
              { key: "recommend", label: "推薦單集", to: "/podcast/recommend" },
              { key: "channels", label: "全部頻道目錄", to: "/podcast/channels" },
            ]}
          />
        </div>

        {/* Horizontal Entity Filter Ribbon */}
        <div className="mt-3.5">
          <PodcastEntityRibbon
            entities={ribbonEntities}
            selectedEntity={currentEntity}
            onSelect={handleSelectEntity}
          />
        </div>
      </div>

      {/* Main 3-Column Episode Grid */}
      <div className="py-6">
        {episodes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-soft p-12 text-center">
            <span className="text-3xl">🎙️</span>
            <h3 className="mt-3 text-[18px] font-semibold text-ink">暫無相關單集</h3>
            <p className="mt-1 text-[16px] text-ink-3">
              目前篩選條件下沒有收錄的單集，請嘗試切換其他實體標籤。
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {episodes.map((ep) => (
              <PodcastEpisodeCard
                key={ep.id}
                episode={ep}
                onPlay={(selected) => setActiveEpisode(selected)}
                isPlaying={activeEpisode?.id === ep.id}
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating Bottom Audio Player */}
      <PodcastPlayerBar
        episode={activeEpisode}
        onClose={() => setActiveEpisode(null)}
      />
    </div>
  );
}
