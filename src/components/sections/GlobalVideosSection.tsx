"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bookmark, ChevronRight, Flame, Play, Youtube } from "lucide-react";
import { buildArticleDetailHref } from "@/lib/detail";
import { GlobalVideoItem, SourceStatus } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: GlobalVideoItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
  compact?: boolean;
  playingVideoId?: string | null;
  onPlayVideo: (video: GlobalVideoItem) => void;
  bookmarks: Set<string>;
  onToggleBookmark: (entry: {
    id: string;
    title: string;
    category: string;
    url: string;
    source: string;
  }) => void;
  onViewAll?: () => void;
}

export function GlobalVideosSection({
  items,
  sourceStatus,
  fetchedFrom,
  compact = false,
  playingVideoId,
  onPlayVideo,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  const displayItems = compact ? items.slice(0, 6) : items;
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  return (
    <section>
      <SectionHeader
        title="全球热门视频"
        ruleBadge="YouTube 热榜 + Google 热搜"
        subtitle="融合 YouTube 当日高播视频与 Google 全球热搜趋势，一图看清世界大众今日聚焦与看点摘要"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        onViewAll={compact ? onViewAll : undefined}
      />

      {displayItems.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          暂无匹配的全球热门视频
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {displayItems.map((item) => {
            const saved = bookmarks.has(item.id);
            const isPlayingThis = playingVideoId === item.videoId;
            const detailHref = buildArticleDetailHref("videos", item.id, {
              title: item.title,
              url: item.relatedNewsUrl || item.url,
              source: item.source,
            });

            return (
              <article
                key={item.id}
                className={`group flex flex-col justify-between border transition-colors ${
                  isPlayingThis
                    ? "border-[#c8102e] bg-red-50/20 dark:border-red-500/70 dark:bg-red-950/15"
                    : "border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-[#111622] dark:hover:border-slate-600"
                }`}
              >
                <div>
                  {/* 16:9 Thumbnail + Play trigger */}
                  <button
                    type="button"
                    onClick={() => onPlayVideo(item)}
                    className="relative block aspect-video w-full overflow-hidden bg-slate-900 text-left"
                    title="站内播放视频"
                  >
                    {!failedThumbs[item.id] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        loading="lazy"
                        onError={() =>
                          setFailedThumbs((prev) => ({ ...prev, [item.id]: true }))
                        }
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-slate-800">
                        <Youtube className="h-10 w-10 text-slate-400" />
                      </div>
                    )}

                    <span className="absolute left-2 top-2 bg-[#c8102e] px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                      {String(item.rank).padStart(2, "0")}
                    </span>

                    {item.duration && (
                      <span className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                        {item.duration}
                      </span>
                    )}

                    <span className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-85 transition-opacity group-hover:bg-black/35 group-hover:opacity-100">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#c8102e]/95 text-white shadow-md">
                        <Play className="ml-0.5 h-4 w-4 fill-current" />
                      </span>
                    </span>
                  </button>

                  <div className="p-3.5 pb-2">
                    {/* Google Trend keyword + view stats */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="inline-flex items-center gap-0.5 bg-slate-900 px-1.5 py-0.5 font-semibold text-white dark:bg-slate-200 dark:text-slate-950">
                        <Flame className="h-2.5 w-2.5 text-[#c8102e] dark:text-[#c8102e]" />
                        {item.trendKeyword}
                      </span>
                      <span className="font-mono text-[#c8102e] dark:text-red-400">
                        {item.searchHeat}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="font-mono text-slate-500 dark:text-slate-400">
                        {item.viewCount}
                      </span>
                    </div>

                    {/* Title -> In-site Secondary Detail Page */}
                    <Link
                      href={detailHref}
                      className="mt-2 block line-clamp-2 text-[15px] font-bold leading-snug text-slate-950 transition-colors group-hover:text-[#c8102e] dark:text-white dark:group-hover:text-red-400"
                    >
                      {item.title}
                    </Link>

                    <p className="mt-1 truncate text-[11px] text-slate-400">
                      {item.channel} · {item.publishedTime}
                    </p>

                    {/* Highlight Summary */}
                    {item.highlightSummary && (
                      <p className="mt-2.5 border-l-2 border-[#c8102e] bg-slate-50 px-2.5 py-1.5 text-xs leading-relaxed text-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
                        {item.highlightSummary}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 px-3.5 py-2 text-xs dark:border-slate-800/80">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onPlayVideo(item)}
                      className={`inline-flex items-center gap-1 font-semibold transition-colors ${
                        isPlayingThis
                          ? "text-[#c8102e] dark:text-red-400"
                          : "text-slate-700 hover:text-[#c8102e] dark:text-slate-300"
                      }`}
                    >
                      <Play className="h-3 w-3 fill-current" />
                      {isPlayingThis ? "播放中" : "站内播放"}
                    </button>

                    <Link
                      href={detailHref}
                      className="inline-flex items-center gap-0.5 text-slate-500 transition-colors hover:text-[#c8102e] dark:text-slate-400"
                    >
                      详情
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onToggleBookmark({
                        id: item.id,
                        title: `【视频热点】${item.title}`,
                        category: "全球热门视频",
                        url: item.url,
                        source: item.source,
                      })
                    }
                    className={`p-1 transition-colors ${
                      saved
                        ? "text-[#c8102e]"
                        : "text-slate-300 hover:text-slate-600 dark:text-slate-600 dark:hover:text-slate-300"
                    }`}
                    aria-label="收藏"
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
                    />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
