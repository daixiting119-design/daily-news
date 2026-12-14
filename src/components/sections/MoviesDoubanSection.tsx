"use client";

import React, { useState } from "react";
import { Bookmark, ExternalLink, Film, Star } from "lucide-react";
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

const TYPE_PILL_STYLE: Record<MediaSubType, string> = {
  电影: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300",
  电视剧: "bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300",
  动漫: "bg-pink-100 text-pink-800 dark:bg-pink-950/70 dark:text-pink-300",
};

export function MoviesDoubanSection({
  allTop5,
  byType,
  monthLabel,
  sourceStatus,
  fetchedFrom,
  compact = false,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  const [subTab, setSubTab] = useState<MovieTab>("综合");

  const tabs: { id: MovieTab; label: string }[] = [
    { id: "综合", label: "综合 Top 5" },
    { id: "电影", label: "新电影 Top 5" },
    { id: "电视剧", label: "新电视剧 Top 5" },
    { id: "动漫", label: "新动漫 Top 5" },
  ];

  // Strictly cap at Top 5 sorted descending by Douban rating
  const activeList = (subTab === "综合" ? allTop5 : byType[subTab]).slice(0, 5);

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm transition-colors dark:border-stone-800 dark:bg-[#15181d] sm:p-6">
      <SectionHeader
        icon={<Film className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
        title="影视资讯"
        ruleBadge={`${monthLabel} · 豆瓣评分前 5`}
        subtitle="当月新上映电影、热播电视剧与新番动漫，严格按豆瓣评分锁定前五佳作"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        accentClass="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60"
        onViewAll={compact ? onViewAll : undefined}
      />

      {/* Sub-category selector: 综合 / 电影 / 电视剧 / 动漫 */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                active
                  ? "bg-emerald-700 text-white shadow-sm dark:bg-emerald-600"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200/80 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-stone-700"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeList.length === 0 ? (
        <p className="py-8 text-center text-sm text-stone-400">
          暂无匹配的当月豆瓣高分影视
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {activeList.map((item, idx) => {
            const rank = idx + 1;
            const saved = bookmarks.has(item.id);
            const starCount = Math.round(item.doubanScore / 2);

            return (
              <article
                key={item.id}
                className="group flex flex-col gap-3 rounded-xl border border-stone-100 bg-stone-50/70 p-4 transition-all hover:border-emerald-200 hover:bg-emerald-50/20 dark:border-stone-800/80 dark:bg-stone-900/40 dark:hover:border-emerald-800/60 sm:flex-row sm:items-center"
              >
                {/* Rank & Score */}
                <div className="flex items-center gap-3 sm:w-36 sm:shrink-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-serif text-sm font-extrabold ${
                      rank === 1
                        ? "bg-amber-400 text-stone-950"
                        : rank === 2
                          ? "bg-stone-300 text-stone-900 dark:bg-stone-600 dark:text-stone-100"
                          : rank === 3
                            ? "bg-amber-700/80 text-white"
                            : "bg-stone-200 text-stone-600 dark:bg-stone-800 dark:text-stone-300"
                    }`}
                  >
                    #{rank}
                  </span>

                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        豆瓣
                      </span>
                      <span className="font-mono text-xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400">
                        {item.doubanScore.toFixed(1)}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-2.5 w-2.5 ${
                            n <= starCount
                              ? "fill-amber-400 text-amber-400"
                              : "text-stone-300 dark:text-stone-700"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold ${TYPE_PILL_STYLE[item.mediaType]}`}
                    >
                      {item.mediaType}
                    </span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-serif text-[16px] font-bold text-stone-900 transition-colors group-hover:text-emerald-700 dark:text-stone-100 dark:group-hover:text-emerald-400"
                    >
                      《{item.title}》
                    </a>
                    <span className="text-[11px] text-stone-400">
                      {item.releaseMonth} · {item.directorOrStudio}
                    </span>
                  </div>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                    {item.summary}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {item.genres.slice(0, 3).map((g) => (
                      <span
                        key={g}
                        className="rounded bg-stone-200/70 px-1.5 py-0.5 text-[10px] text-stone-600 dark:bg-stone-800 dark:text-stone-400"
                      >
                        {g}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-center justify-end gap-2 sm:flex-col">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-50 dark:border-emerald-800 dark:bg-stone-900 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                  >
                    豆瓣详情
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleBookmark({
                        id: item.id,
                        title: `【${item.mediaType}】《${item.title}》豆瓣 ${item.doubanScore.toFixed(1)}`,
                        category: "影视 · 豆瓣Top5",
                        url: item.url,
                        source: "豆瓣评分榜",
                      })
                    }
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors ${
                      saved
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                        : "text-stone-400 hover:bg-stone-200/60 hover:text-stone-700 dark:hover:bg-stone-800"
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
                    />
                    {saved ? "已收藏" : "想看"}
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
