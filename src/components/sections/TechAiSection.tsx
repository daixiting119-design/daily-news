"use client";

import React from "react";
import { Bookmark, ExternalLink, Sparkles } from "lucide-react";
import { SourceStatus, TechNewsItem } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: TechNewsItem[];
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

export function TechAiSection({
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
        icon={<Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
        title="科技资讯"
        ruleBadge="AI 前沿动态"
        subtitle="聚焦大模型、AI Agent、多模态、开源生态与算力突破"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        accentClass="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60"
        onViewAll={compact ? onViewAll : undefined}
      />

      {displayItems.length === 0 ? (
        <p className="py-8 text-center text-sm text-stone-400">
          暂无匹配的 AI 科技资讯
        </p>
      ) : (
        <div
          className={`mt-5 grid gap-4 ${
            compact ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 md:grid-cols-2"
          }`}
        >
          {displayItems.map((item) => {
            const saved = bookmarks.has(item.id);
            return (
              <article
                key={item.id}
                className="group flex flex-col justify-between rounded-xl border border-stone-100 bg-stone-50/60 p-4 transition-all hover:border-blue-200 hover:bg-blue-50/20 dark:border-stone-800/80 dark:bg-stone-900/40 dark:hover:border-blue-800/60"
              >
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md bg-blue-100/80 px-2 py-0.5 text-[11px] font-medium text-blue-800 dark:bg-blue-950/70 dark:text-blue-300"
                      >
                        {tag}
                      </span>
                    ))}
                    <span className="ml-auto text-[11px] text-stone-400">
                      {item.source}
                    </span>
                  </div>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block font-serif text-[16px] font-semibold leading-snug text-stone-900 transition-colors group-hover:text-blue-700 dark:text-stone-100 dark:group-hover:text-blue-400"
                  >
                    {item.title}
                  </a>

                  <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-stone-600 dark:text-stone-400">
                    {item.summary}
                  </p>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-stone-200/60 pt-2.5 dark:border-stone-800">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
                  >
                    阅读原文
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleBookmark({
                        id: item.id,
                        title: item.title,
                        category: "科技 · AI前沿",
                        url: item.url,
                        source: item.source,
                      })
                    }
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors ${
                      saved
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                        : "text-stone-400 hover:bg-stone-200/70 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
                    }`}
                    aria-label="收藏"
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
                    />
                    {saved ? "已收藏" : "收藏"}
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
