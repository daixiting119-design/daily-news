"use client";

import React from "react";
import { Bookmark, ExternalLink, Laugh } from "lucide-react";
import { FunnyNewsItem, SourceStatus } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: FunnyNewsItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
  compact?: boolean;
  laughsMap: Record<string, boolean>;
  onToggleLaugh: (id: string) => void;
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

export function FunnyNewsSection({
  items,
  sourceStatus,
  fetchedFrom,
  compact = false,
  laughsMap,
  onToggleLaugh,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  const displayItems = compact ? items.slice(0, 4) : items;

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm transition-colors dark:border-stone-800 dark:bg-[#15181d] sm:p-6">
      <SectionHeader
        icon={<Laugh className="h-4 w-4 text-orange-600 dark:text-orange-400" />}
        title="搞笑新闻"
        ruleBadge="每日轻松一笑"
        subtitle="今日离谱奇闻、动物整活与打工人快乐源泉，已自动过滤负面新闻"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        accentClass="bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800/60"
        onViewAll={compact ? onViewAll : undefined}
      />

      {displayItems.length === 0 ? (
        <p className="py-8 text-center text-sm text-stone-400">
          暂无匹配的搞笑新闻
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {displayItems.map((item) => {
            const laughed = Boolean(laughsMap[item.id]);
            const laughCount = item.baseLaughs + (laughed ? 1 : 0);
            const saved = bookmarks.has(item.id);

            return (
              <article
                key={item.id}
                className="group flex flex-col justify-between rounded-xl border border-orange-100 bg-orange-50/30 p-4 transition-all hover:border-orange-200 hover:bg-orange-50/50 dark:border-stone-800 dark:bg-stone-900/40 dark:hover:border-orange-900/60"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-semibold text-orange-800 dark:bg-orange-950/70 dark:text-orange-300">
                      # {item.tag}
                    </span>
                    <span className="text-[11px] text-stone-400">
                      {item.source}
                    </span>
                  </div>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block font-serif text-[16px] font-bold leading-snug text-stone-900 transition-colors group-hover:text-orange-700 dark:text-stone-100 dark:group-hover:text-orange-400"
                  >
                    {item.title}
                  </a>

                  <p className="mt-2 text-[13px] leading-relaxed text-stone-600 dark:text-stone-400">
                    {item.summary}
                  </p>

                  <div className="mt-2.5 rounded-lg border border-dashed border-orange-200/90 bg-white/80 px-3 py-2 text-xs text-orange-900/90 dark:border-orange-900/40 dark:bg-stone-950/40 dark:text-orange-200/90">
                    💬 {item.punchline}
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-orange-100 pt-2.5 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={() => onToggleLaugh(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all active:scale-95 ${
                      laughed
                        ? "bg-orange-500 text-white shadow-sm"
                        : "bg-orange-100/80 text-orange-800 hover:bg-orange-200/80 dark:bg-orange-950/60 dark:text-orange-300 dark:hover:bg-orange-900/60"
                    }`}
                  >
                    <span>😂</span>
                    <span>{laughed ? "已笑倒" : "哈哈 +1"}</span>
                    <span className="font-mono text-[11px] opacity-90">
                      {laughCount}
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-orange-700 dark:text-stone-400"
                    >
                      原文
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark({
                          id: item.id,
                          title: item.title,
                          category: "搞笑 · 今日乐子",
                          url: item.url,
                          source: item.source,
                        })
                      }
                      className={`rounded p-1 transition-colors ${
                        saved
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                      }`}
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
