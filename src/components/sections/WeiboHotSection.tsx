"use client";

import React from "react";
import { Bookmark, ExternalLink, Flame } from "lucide-react";
import { EntertainmentItem, SourceStatus } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: EntertainmentItem[];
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
  爆: "bg-red-600 text-white",
  沸: "bg-rose-500 text-white",
  热: "bg-orange-500 text-white",
  新: "bg-pink-500 text-white",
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
  // Strictly enforce Top 5
  const top5 = items.slice(0, 5);

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm transition-colors dark:border-stone-800 dark:bg-[#15181d] sm:p-6">
      <SectionHeader
        icon={<Flame className="h-4 w-4 text-rose-600 dark:text-rose-400" />}
        title="国内娱乐八卦"
        ruleBadge="微博热搜前 5"
        subtitle="实时聚焦国内文娱热度风向，严格锁定微博热搜榜前五位"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        accentClass="bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60"
        onViewAll={compact ? onViewAll : undefined}
      />

      {top5.length === 0 ? (
        <p className="py-8 text-center text-sm text-stone-400">
          暂无匹配的娱乐热搜话题
        </p>
      ) : (
        <ol className="mt-4 divide-y divide-stone-100 dark:divide-stone-800/80">
          {top5.map((item, idx) => {
            const rank = idx + 1;
            const saved = bookmarks.has(item.id);
            const rankColor =
              rank === 1
                ? "text-red-600 dark:text-red-400"
                : rank === 2
                  ? "text-rose-500 dark:text-rose-400"
                  : rank === 3
                    ? "text-orange-500 dark:text-orange-400"
                    : "text-stone-400 dark:text-stone-500";

            return (
              <li
                key={item.id}
                className="group flex items-start gap-3.5 py-3.5 first:pt-2 last:pb-1"
              >
                <span
                  className={`mt-0.5 w-6 shrink-0 text-center font-serif text-lg font-extrabold italic ${rankColor}`}
                >
                  {rank}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-stone-900 transition-colors group-hover:text-rose-600 dark:text-stone-100 dark:group-hover:text-rose-400"
                    >
                      {item.title}
                    </a>
                    {item.hotTag && (
                      <span
                        className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-bold ${
                          HOT_TAG_STYLE[item.hotTag] ?? "bg-rose-500 text-white"
                        }`}
                      >
                        {item.hotTag}
                      </span>
                    )}
                  </div>

                  {!compact && (
                    <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
                      {item.summary}
                    </p>
                  )}

                  <div className="mt-1.5 flex items-center gap-3 text-[11px] text-stone-400">
                    <span className="inline-flex items-center gap-1 font-medium text-rose-600/90 dark:text-rose-400/90">
                      <Flame className="h-3 w-3" />
                      热度 {item.heat}
                    </span>
                    <span>{item.source}</span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-md p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-rose-600 dark:hover:bg-stone-800"
                    title="打开微博话题"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleBookmark({
                        id: item.id,
                        title: item.title,
                        category: "娱乐 · 热搜Top5",
                        url: item.url,
                        source: item.source,
                      })
                    }
                    className={`rounded-md p-1.5 transition-colors ${
                      saved
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"
                    }`}
                    title={saved ? "取消收藏" : "收藏"}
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
