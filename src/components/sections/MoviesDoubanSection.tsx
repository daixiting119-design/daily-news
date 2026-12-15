"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bookmark, ChevronRight, Film } from "lucide-react";
import { buildArticleDetailHref } from "@/lib/detail";
import { MediaSubType, MovieMediaItem, SourceStatus } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

type MovieTab = "综合" | MediaSubType;

interface Props {
  allTop5: MovieMediaItem[];
  byType: {
    电影: MovieMediaItem[];
    电视剧: MovieMediaItem[];
    动漫: MovieMediaItem[];
  };
  monthLabel: string;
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

export function MoviesDoubanSection({
  allTop5,
  byType,
  monthLabel,
  sourceStatus,
  fetchedFrom,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  const [subTab, setSubTab] = useState<MovieTab>("综合");
  const [failedPosters, setFailedPosters] = useState<Record<string, boolean>>({});

  const tabs: { id: MovieTab; label: string }[] = [
    { id: "综合", label: "综合前五" },
    { id: "电影", label: "新电影" },
    { id: "电视剧", label: "新电视剧" },
    { id: "动漫", label: "新动漫" },
  ];

  const activeList = (subTab === "综合" ? allTop5 : byType[subTab]).slice(0, 5);

  return (
    <section>
      <SectionHeader
        title="当月影视"
        ruleBadge={`${monthLabel} 新上映 · 豆瓣前 5`}
        subtitle="严格限定当月/当年新上映电影、电视剧与动漫（排除历史老片），按豆瓣评分取前五"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        onViewAll={onViewAll}
      />

      {/* Minimalist underline sub-tabs */}
      <div className="mt-2 flex items-center gap-6 border-b border-slate-200 dark:border-slate-800">
        {tabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`border-b-2 pb-2 pt-1 text-xs font-semibold transition-colors ${
                active
                  ? "border-[#c8102e] text-[#c8102e] dark:text-red-400"
                  : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeList.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          暂无匹配的当月新上映影视作品
        </p>
      ) : (
        <ol className="divide-y divide-slate-200 dark:divide-slate-800">
          {activeList.map((item, idx) => {
            const rank = idx + 1;
            const saved = bookmarks.has(item.id);
            const detailHref = buildArticleDetailHref("movies", item.id, {
              title: item.title,
              url: item.url,
              source: "豆瓣评分榜",
            });
            const proxiedPoster =
              item.posterUrl && !failedPosters[item.id]
                ? `/api/image?url=${encodeURIComponent(item.posterUrl)}&ref=${encodeURIComponent("https://movie.douban.com/")}`
                : null;

            return (
              <li
                key={item.id}
                className="group flex items-start gap-3.5 py-3.5 sm:items-center sm:gap-5"
              >
                {/* Movie Poster (proxied cleanly against Douban hotlink blocks) */}
                <Link
                  href={detailHref}
                  className="relative h-20 w-14 shrink-0 overflow-hidden border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900 sm:h-24 sm:w-16"
                >
                  {proxiedPoster ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={proxiedPoster}
                      alt={`${item.title} 海报`}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedPosters((prev) => ({ ...prev, [item.id]: true }))
                      }
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <Film className="h-5 w-5" />
                    </div>
                  )}
                  <span
                    className={`absolute left-0 top-0 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white ${
                      rank <= 3 ? "bg-[#c8102e]" : "bg-slate-800/90"
                    }`}
                  >
                    {String(rank).padStart(2, "0")}
                  </span>
                </Link>

                {/* Info + Score */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-slate-300 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
                      {item.mediaType}
                    </span>
                    <span className="inline-flex items-baseline gap-1 bg-emerald-50 px-1.5 py-0.5 dark:bg-emerald-950/50">
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400">
                        豆瓣
                      </span>
                      <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        {item.doubanScore.toFixed(1)}
                      </span>
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {item.releaseMonth} · {item.directorOrStudio}
                    </span>
                  </div>

                  <Link
                    href={detailHref}
                    className="mt-1.5 block text-[15px] font-bold leading-snug text-slate-950 transition-colors group-hover:text-[#c8102e] dark:text-white dark:group-hover:text-red-400"
                  >
                    《{item.title}》
                  </Link>

                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {item.summary}
                  </p>

                  <div className="mt-2 flex items-center justify-between text-xs sm:hidden">
                    <Link
                      href={detailHref}
                      className="inline-flex items-center gap-0.5 font-medium text-slate-600 hover:text-[#c8102e] dark:text-slate-400"
                    >
                      详情
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark({
                          id: item.id,
                          title: `【${item.mediaType}】《${item.title}》豆瓣 ${item.doubanScore.toFixed(1)}`,
                          category: "当月影视 · 豆瓣前5",
                          url: item.url,
                          source: "豆瓣评分榜",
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
                </div>

                <div className="hidden shrink-0 items-center gap-3 text-xs sm:flex">
                  <Link
                    href={detailHref}
                    className="inline-flex items-center gap-0.5 font-medium text-slate-600 hover:text-[#c8102e] dark:text-slate-400"
                  >
                    详情
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleBookmark({
                        id: item.id,
                        title: `【${item.mediaType}】《${item.title}》豆瓣 ${item.doubanScore.toFixed(1)}`,
                        category: "当月影视 · 豆瓣前5",
                        url: item.url,
                        source: "豆瓣评分榜",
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
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
