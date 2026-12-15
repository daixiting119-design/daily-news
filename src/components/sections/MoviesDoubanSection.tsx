"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bookmark, ChevronRight } from "lucide-react";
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
  compact = false,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  const [subTab, setSubTab] = useState<MovieTab>("综合");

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
        onViewAll={compact ? onViewAll : undefined}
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
            return (
              <li
                key={item.id}
                className="group flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:gap-5"
              >
                <div className="flex items-center gap-3 sm:w-32 sm:shrink-0">
                  <span
                    className={`w-6 font-mono text-base font-bold ${
                      rank <= 3
                        ? "text-[#c8102e] dark:text-red-400"
                        : "text-slate-400"
                    }`}
                  >
                    {String(rank).padStart(2, "0")}
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-[11px] text-slate-400">豆瓣</span>
                    <span className="font-mono text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      {item.doubanScore.toFixed(1)}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-slate-300 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
                      {item.mediaType}
                    </span>
                    <Link
                      href={buildArticleDetailHref("movies", item.id, {
                        title: item.title,
                        url: item.url,
                        source: "豆瓣评分榜",
                      })}
                      className="text-[15px] font-bold text-slate-950 transition-colors group-hover:text-[#c8102e] dark:text-white dark:group-hover:text-red-400"
                    >
                      《{item.title}》
                    </Link>
                    <span className="text-[11px] text-slate-400">
                      {item.releaseMonth} · {item.directorOrStudio}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                    {item.summary}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3 text-xs">
                  <Link
                    href={buildArticleDetailHref("movies", item.id, {
                      title: item.title,
                      url: item.url,
                      source: "豆瓣评分榜",
                    })}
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
