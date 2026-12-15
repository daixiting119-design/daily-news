"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, ChevronRight } from "lucide-react";
import { buildArticleDetailHref } from "@/lib/detail";
import { SourceStatus, WeiboHotItem } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: WeiboHotItem[];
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

const HOT_TAG_STYLE: Record<string, string> = {
  爆: "bg-[#c8102e] text-white",
  沸: "bg-red-500 text-white",
  热: "bg-amber-600 text-white",
  新: "bg-slate-800 text-white dark:bg-slate-600",
};

export function WeiboHotSection({
  items,
  sourceStatus,
  fetchedFrom,
  compact = false,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  // Strictly Top 10 overall Weibo Hot Search
  const top10 = items.slice(0, 10);

  return (
    <section>
      <SectionHeader
        title="微博热搜"
        ruleBadge="综合排名前 10"
        subtitle="实时同步全站综合热度榜单（社会 / 财经 / 民生 / 科技 / 文娱）"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        onViewAll={compact ? onViewAll : undefined}
      />

      {top10.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          暂无匹配的微博热搜话题
        </p>
      ) : (
        <ol className="mt-2 divide-y divide-slate-100 dark:divide-slate-800/80">
          {top10.map((item, idx) => {
            const rank = idx + 1;
            const saved = bookmarks.has(item.id);
            const isTop3 = rank <= 3;

            return (
              <li
                key={item.id}
                className="group flex items-center gap-3 py-2.5"
              >
                <span
                  className={`w-6 shrink-0 font-mono text-sm font-bold ${
                    isTop3
                      ? "text-[#c8102e] dark:text-red-400"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {String(rank).padStart(2, "0")}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Link
                      href={buildArticleDetailHref("weibo", item.id, {
                        title: item.title,
                        url: item.url,
                        source: item.source,
                      })}
                      className="truncate text-[14px] font-medium text-slate-900 transition-colors group-hover:text-[#c8102e] dark:text-slate-100 dark:group-hover:text-red-400"
                      title={item.title}
                    >
                      {item.title}
                    </Link>
                    {item.hotTag && (
                      <span
                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm text-[10px] font-bold ${
                          HOT_TAG_STYLE[item.hotTag] ?? "bg-[#c8102e] text-white"
                        }`}
                      >
                        {item.hotTag}
                      </span>
                    )}
                  </div>

                  {!compact && (
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {item.summary}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2 text-[11px] text-slate-400">
                  <span className="hidden rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300 sm:inline">
                    {item.category}
                  </span>
                  <span className="w-14 text-right font-mono tabular-nums">
                    {item.heat}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleBookmark({
                        id: item.id,
                        title: item.title,
                        category: "微博热搜 Top 10",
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
                      className={`h-3 w-3 ${saved ? "fill-current" : ""}`}
                    />
                  </button>
                  {!compact && (
                    <Link
                      href={buildArticleDetailHref("weibo", item.id, {
                        title: item.title,
                        url: item.url,
                        source: item.source,
                      })}
                      className="p-1 text-slate-400 hover:text-[#c8102e]"
                      title="查看热搜详情"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
