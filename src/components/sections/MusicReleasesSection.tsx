"use client";

import React from "react";
import { ArrowUpRight, Bookmark, Music2, Pause, Play, Volume2 } from "lucide-react";
import { MusicReleaseItem, SourceStatus } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: MusicReleaseItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
  compact?: boolean;
  playingId: string | null;
  isPlaying: boolean;
  onPlayTrack: (item: MusicReleaseItem) => void;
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

export function MusicReleasesSection({
  items,
  sourceStatus,
  fetchedFrom,
  compact = false,
  playingId,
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
        ruleBadge="仅新专辑 / 新单曲 · 支持直接听歌"
        subtitle="每日新发专辑、EP 与单曲纯净榜单，屏蔽演唱会/综艺/八卦，点击封面或播放键即可在线试听"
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
            const activePlaying = isCurrent && isPlaying;
            const hasPreview = Boolean(item.previewUrl);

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
                  onClick={() => hasPreview && onPlayTrack(item)}
                  disabled={!hasPreview}
                  className="relative h-16 w-16 shrink-0 overflow-hidden bg-slate-900 disabled:cursor-not-allowed"
                  title={
                    hasPreview
                      ? activePlaying
                        ? "暂停试听"
                        : "点击直接试听（30秒片段）"
                      : "暂无试听音频"
                  }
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

                  {hasPreview && (
                    <span
                      className={`absolute inset-0 flex items-center justify-center transition-opacity ${
                        activePlaying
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
                  )}
                </button>

                {/* Track Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <span className="bg-slate-900 px-1.5 py-0.5 font-semibold text-white dark:bg-slate-200 dark:text-slate-950">
                      {item.releaseType}
                    </span>
                    <span className="truncate text-slate-400">
                      {item.releaseDate}
                    </span>
                  </div>

                  <p
                    className="mt-1 truncate text-sm font-bold text-slate-950 dark:text-white"
                    title={item.title}
                  >
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {item.artist}
                    {item.previewTrackName && item.releaseType === "新专辑"
                      ? ` · 试听：${item.previewTrackName}`
                      : ""}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    {hasPreview ? (
                      <button
                        type="button"
                        onClick={() => onPlayTrack(item)}
                        className={`inline-flex items-center gap-1 font-semibold ${
                          activePlaying
                            ? "text-[#c8102e] dark:text-red-400"
                            : "text-slate-700 hover:text-[#c8102e] dark:text-slate-300"
                        }`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        {activePlaying ? "正在播放" : "立即试听"}
                      </button>
                    ) : (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-slate-500 hover:text-[#c8102e]"
                      >
                        去平台听
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    )}

                    <div className="flex items-center gap-1.5">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-400 hover:text-[#c8102e]"
                        title="在 Apple Music 打开完整版"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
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
