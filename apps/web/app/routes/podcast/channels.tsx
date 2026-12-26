import { useState } from "react";
import { Link, useLoaderData } from "react-router";
import { apiGet } from "../../lib/api.server";
import { pageMeta } from "../../lib/seo";
import type { PodcastChannelItem } from "@888news/backend/publication/podcast";
import { PodcastChannelCard } from "../../components/podcast-channel-card";
import { useFollowedPodcasts } from "../../lib/local-state";
import { PillTabs } from "../../components/ui/Tabs";
import { IconSearch } from "../../components/icons";
import { useImeInputProps } from "../../lib/ime";

interface LoaderData {
  total: number;
  channels: PodcastChannelItem[];
}

export async function loader({ request }: { request: Request }): Promise<LoaderData> {
  const data = await apiGet<{ total: number; channels: PodcastChannelItem[] }>(
    "/api/site/podcast/channels",
    { request, signal: request.signal }
  ).catch(() => ({ total: 0, channels: [] }));

  return data;
}

export function meta({ matches }: { matches?: unknown }) {
  return pageMeta({
    title: "Podcast 頻道目錄",
    matches,
    description: "探索收錄之全球 100 個頂級科技、趨勢與商業 Podcast 頻道，建立專屬追蹤清單。",
    path: "/podcast/channels",
  });
}

export function headers() {
  return { "Cache-Control": "public, max-age=0, s-maxage=120, stale-while-revalidate=240" };
}

export default function PodcastChannelsPage() {
  const { total, channels } = useLoaderData<typeof loader>();
  const followedIds = useFollowedPodcasts();
  const [activeTab, setActiveTab] = useState<"all" | "followed">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const imeInputProps = useImeInputProps();

  const filteredChannels = channels.filter((c) => {
    if (activeTab === "followed" && !followedIds.includes(c.id)) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="pb-10 pt-4 lg:pt-0">
      {/* Compact Header & Controls */}
      <div className="pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold tracking-tight text-ink lg:hidden">
              全部 Podcast 頻道
            </h1>
            <h1 className="sr-only">全部 Podcast 頻道</h1>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-3 lg:mt-0">
              精選收錄 {total} 個指標性科技與財經節目，一鍵追蹤建立專屬內容串流
            </p>
          </div>

          <PillTabs
            layoutId="podcast-mode"
            label="Podcast 檢視"
            active="channels"
            size="sm"
            className="shrink-0"
            items={[
              { key: "recommend", label: "推薦單集", to: "/podcast/recommend" },
              { key: "channels", label: "全部頻道目錄", to: "/podcast/channels" },
            ]}
          />
        </div>

        {/* Filter Controls: Tabs & Search Input */}
        <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <PillTabs
            layoutId="podcast-channel-filter"
            label="頻道篩選"
            size="sm"
            active={activeTab}
            onSelect={(k) => setActiveTab(k as "all" | "followed")}
            items={[
              { key: "all", label: `全部頻道 (${channels.length})` },
              { key: "followed", label: `已追蹤 (${followedIds.length})` },
            ]}
          />

          <div className="relative w-full sm:w-64">
            <IconSearch size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-4" />
            <input
              type="search"
              placeholder="搜尋頻道名稱或簡介..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              {...imeInputProps}
              className="h-9 w-full rounded-full bg-bg-sunk pl-9 pr-4 text-[13.5px] text-ink outline-none ring-1 ring-inset ring-line-soft transition-[background-color,box-shadow] placeholder:text-ink-4 hover:ring-line-strong focus:bg-surface focus:ring-accent"
            />
          </div>
        </div>
      </div>

      {/* 3-Column Channels Grid */}
      <div className="py-6">
        {filteredChannels.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-soft p-12 text-center">
            <span className="text-3xl">📡</span>
            <h3 className="mt-3 text-[18px] font-semibold text-ink">
              {activeTab === "followed" ? "尚未追蹤任何頻道" : "找不到符合的頻道"}
            </h3>
            <p className="mt-1 text-[16px] text-ink-3">
              {activeTab === "followed"
                ? "點擊頻道右側的「+」按鈕，即可將感興趣的播客加入追蹤清單。"
                : "請嘗試搜尋其他關鍵字。"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredChannels.map((channel) => (
              <PodcastChannelCard key={channel.id} channel={channel} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
