"use client";

import React from "react";
import { Bookmark, Disc3, ExternalLink, Music2, ShieldCheck } from "lucide-react";
import { MusicReleaseItem, SourceStatus } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: MusicReleaseItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
  compact?: boolean;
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

const RELEASE_BADGE: Record<MusicReleaseItem["releaseType"], string> = {
  新专辑:
    "bg-violet-600 text-white dark:bg-violet-500",
  新单曲:
    "bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-950/70 dark:text-fuchsia-300",
  EP: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300",
};

export function MusicReleasesSection({
  items,
  sourceStatus,
  fetchedFrom,
  compact = false,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  const displayItems = compact ? items.slice(0, 4) : items;

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm transition-colors dark:border-stone-800 dark:bg-[#15181d] sm:p-6">
      <SectionHeader
        icon={<Disc3 className="h-4 w-4 text-violet-600 dark:text-violet-400" />}
        title="音乐资讯"
        ruleBadge="仅新专辑 / 新歌曲"
        subtitle="每日新歌新碟纯净雷达：只保留新发布专辑、EP与单曲，严格过滤巡演/综艺/八卦"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        accentClass="bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/60"
        onViewAll={compact ? onViewAll : undefined}
      />

      <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-lg bg-violet-50/80 px-3 py-1.5 text-[11px] font-medium text-violet-800 dark:bg-violet-950/30 dark:text-violet-300">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        纯净发行过滤器已开启：仅推送每日新专辑与新歌曲发行动态
      </div>

      {displayItems.length === 0 ? (
        <p className="py-8 text-center text-sm text-stone-400">
          暂无匹配的新专辑或新单曲资讯
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {displayItems.map((item) => {
            const saved = bookmarks.has(item.id);
            return (
              <article
                key={item.id}
                className="group flex gap-4 rounded-xl border border-stone-100 bg-stone-50/70 p-3.5 transition-all hover:border-violet-200 hover:bg-violet-50/20 dark:border-stone-800/80 dark:bg-stone-900/40 dark:hover:border-violet-800/60"
              >
                {/* Album / Vinyl Artwork */}
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-stone-200/80 bg-gradient-to-br from-violet-900 via-fuchsia-900 to-stone-900 shadow-sm dark:border-stone-700">
                  {item.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.coverUrl}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-violet-300/30 bg-stone-950/80">
                        <Music2 className="h-5 w-5 text-violet-300" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold ${RELEASE_BADGE[item.releaseType]}`}
                      >
                        {item.releaseType}
                      </span>
                      <span className="text-[11px] text-stone-400">
                        {item.genre}
                      </span>
                      <span className="ml-auto text-[11px] text-stone-400">
                        {item.releaseDate}
                      </span>
                    </div>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 block truncate font-serif text-[15px] font-bold text-stone-900 transition-colors group-hover:text-violet-700 dark:text-stone-100 dark:group-hover:text-violet-400"
                    >
                      {item.title}
                    </a>
                    <p className="text-xs font-medium text-violet-700/90 dark:text-violet-300/90">
                      {item.artist}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                      {item.summary}
                    </p>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-700 hover:underline dark:text-violet-400"
                    >
                      试听 / 详情
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark({
                          id: item.id,
                          title: `${item.artist} ${item.title}`,
                          category: "音乐 · 新歌新专",
                          url: item.url,
                          source: item.source,
                        })
                      }
                      className={`rounded p-1 transition-colors ${
                        saved
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                      }`}
                      title={saved ? "取消收藏" : "收藏"}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
                      />
                    </button>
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
