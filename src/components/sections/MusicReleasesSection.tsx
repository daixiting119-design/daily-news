"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, ChevronRight, Music2, Pause, Play, Volume2, Youtube } from "lucide-react";
import { buildArticleDetailHref } from "@/lib/detail";
import { MusicReleaseItem, SourceStatus } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: MusicReleaseItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
  compact?: boolean;
  playingId: string | null;
  loadingId: string | null;
  isPlaying: boolean;
  onPlayTrack: (item: MusicReleaseItem, prefer?: "netease" | "youtube") => void;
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

function formatDuration(sec?: number): string {
  if (!sec || sec <= 0) return "";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function MusicReleasesSection({
  items,
  sourceStatus,
  fetchedFrom,
  compact = false,
  playingId,
  loadingId,
  isPlaying,
  onPlayTrack,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  const displayItems = compact ? items.slice(0, 6) : items;

  return (
    <section>
      <SectionHeader
        title="音乐新声"
        ruleBadge="网易云 / YouTube · 完整歌曲"
        subtitle="仅收录每日新发专辑与单曲，支持在页面内直接播放完整歌曲（网易云直连或 YouTube 完整版）"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        onViewAll={compact ? onViewAll : undefined}
      />

      {displayItems.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          暂无匹配的新专辑或新单曲
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {displayItems.map((item) => {
            const saved = bookmarks.has(item.id);
            const isCurrent = playingId === item.id;
            const isLoading = loadingId === item.id;
            const activePlaying = isCurrent && isPlaying;
            const durationStr = formatDuration(item.durationSec);

            return (
              <article
                key={item.id}
                className={`group flex items-center gap-3.5 border p-3 transition-colors ${
                  isCurrent
                    ? "border-[#c8102e] bg-red-50/30 dark:border-red-500/70 dark:bg-red-950/20"
                    : "border-slate-200 bg-white hover:border-slate-400 dark:border-slate-800 dark:bg-[#111622] dark:hover:border-slate-600"
                }`}
              >
                {/* Cover + Play overlay */}
                <button
                  type="button"
                  onClick={() => onPlayTrack(item, "netease")}
                  className="relative h-16 w-16 shrink-0 overflow-hidden bg-slate-900"
                  title={activePlaying ? "暂停播放" : "播放完整歌曲"}
                >
                  {item.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-800">
                      <Music2 className="h-6 w-6 text-slate-400" />
                    </div>
                  )}

                  <span
                    className={`absolute inset-0 flex items-center justify-center transition-opacity ${
                      activePlaying || isLoading
                        ? "bg-black/45 opacity-100"
                        : "bg-black/35 opacity-80 group-hover:opacity-100"
                    }`}
                  >
                    {activePlaying ? (
                      <Pause className="h-6 w-6 fill-white text-white" />
                    ) : (
                      <Play className="ml-0.5 h-6 w-6 fill-white text-white" />
                    )}
                  </span>
                </button>

                {/* Track Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <span className="bg-slate-900 px-1.5 py-0.5 font-semibold text-white dark:bg-slate-200 dark:text-slate-950">
                      {item.releaseType}
                    </span>
                    {durationStr && (
                      <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                        {durationStr}
                      </span>
                    )}
                    <span className="truncate text-slate-400">
                      {item.releaseDate}
                    </span>
                  </div>

                  <Link
                    href={buildArticleDetailHref("music", item.id, {
                      title: `${item.artist} - ${item.title}`,
                      url: item.url,
                      source: item.source,
                    })}
                    className="mt-1 block truncate text-sm font-bold text-slate-950 transition-colors hover:text-[#c8102e] dark:text-white dark:hover:text-red-400"
                    title={item.title}
                  >
                    {item.title}
                  </Link>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {item.artist}
                    {item.albumName && item.albumName !== item.title.replace(/[《》]/g, "")
                      ? ` · 《${item.albumName}》`
                      : ""}
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onPlayTrack(item, "netease")}
                        disabled={isLoading}
                        className={`inline-flex items-center gap-1 font-semibold ${
                          activePlaying
                            ? "text-[#c8102e] dark:text-red-400"
                            : "text-slate-700 hover:text-[#c8102e] dark:text-slate-300"
                        }`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        {isLoading
                          ? "加载中..."
                          : activePlaying
                            ? "正在播放"
                            : "听完整版"}
                      </button>

                      <button
                        type="button"
                        onClick={() => onPlayTrack(item, "youtube")}
                        disabled={isLoading}
                        title="用 YouTube 播放完整版"
                        className="inline-flex items-center gap-0.5 border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 transition-colors hover:border-[#c8102e] hover:text-[#c8102e] dark:border-slate-700 dark:text-slate-400"
                      >
                        <Youtube className="h-3 w-3" />
                        YT
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Link
                        href={buildArticleDetailHref("music", item.id, {
                          title: `${item.artist} - ${item.title}`,
                          url: item.url,
                          source: item.source,
                        })}
                        className="text-slate-400 hover:text-[#c8102e]"
                        title="查看歌曲详情与歌词"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleBookmark({
                            id: item.id,
                            title: `${item.artist} ${item.title}`,
                            category: "音乐新声",
                            url: item.url,
                            source: item.source,
                          })
                        }
                        className={`p-0.5 transition-colors ${
                          saved
                            ? "text-[#c8102e]"
                            : "text-slate-300 hover:text-slate-600 dark:text-slate-600"
                        }`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
