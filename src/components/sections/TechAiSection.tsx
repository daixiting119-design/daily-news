"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, ChevronRight } from "lucide-react";
import { buildArticleDetailHref } from "@/lib/detail";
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
  const displayItems = compact ? items.slice(0, 5) : items;
  const lead = displayItems[0];
  const rest = displayItems.slice(1);

  return (
    <section>
      <SectionHeader
        title="科技前沿"
        ruleBadge="AI 前沿 · 大白话简评"
        subtitle="聚焦大模型、AI Agent 与算力突破，自动中文译编并附通俗易懂的简评"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        onViewAll={compact ? onViewAll : undefined}
      />

      {displayItems.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          暂无匹配的科技前沿资讯
        </p>
      ) : (
        <div className="mt-2 divide-y divide-slate-200 dark:divide-slate-800">
          {/* Lead story */}
          {lead && (
            <article className="group py-4">
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#c8102e] dark:text-red-400">
                    头条
                  </span>
                  <span>{lead.tags.join(" · ")}</span>
                </div>
                <span>{lead.source}</span>
              </div>

              <Link
                href={buildArticleDetailHref("tech", lead.id, {
                  title: lead.title,
                  url: lead.url,
                  source: lead.source,
                })}
                className="mt-1.5 block text-lg font-bold leading-snug text-slate-950 transition-colors group-hover:text-[#c8102e] dark:text-white dark:group-hover:text-red-400 sm:text-xl"
              >
                {lead.title}
              </Link>

              <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">
                {lead.summary}
              </p>

              {lead.commentary && (
                <div className="mt-2.5 border-l-2 border-[#c8102e] bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
                  <span className="mr-1.5 font-bold text-[#c8102e] dark:text-red-400">
                    大白话简评：
                  </span>
                  {lead.commentary}
                </div>
              )}

              <div className="mt-2.5 flex items-center justify-between text-xs">
                <Link
                  href={buildArticleDetailHref("tech", lead.id, {
                    title: lead.title,
                    url: lead.url,
                    source: lead.source,
                  })}
                  className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-[#c8102e] dark:text-slate-300"
                >
                  阅读全文
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    onToggleBookmark({
                      id: lead.id,
                      title: lead.title,
                      category: "科技 · AI",
                      url: lead.url,
                      source: lead.source,
                    })
                  }
                  className={`inline-flex items-center gap-1 transition-colors ${
                    bookmarks.has(lead.id)
                      ? "text-[#c8102e]"
                      : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${bookmarks.has(lead.id) ? "fill-current" : ""}`}
                  />
                </button>
              </div>
            </article>
          )}

          {/* Secondary clean list */}
          {rest.map((item) => {
            const saved = bookmarks.has(item.id);
            return (
              <article
                key={item.id}
                className="group flex items-start justify-between gap-4 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[11px] text-slate-400">
                    <span className="font-medium text-slate-600 dark:text-slate-300">
                      {item.tags[0]}
                    </span>
                    <span>·</span>
                    <span>{item.source}</span>
                  </div>
                  <Link
                    href={buildArticleDetailHref("tech", item.id, {
                      title: item.title,
                      url: item.url,
                      source: item.source,
                    })}
                    className="mt-1 block text-[15px] font-semibold leading-snug text-slate-900 transition-colors group-hover:text-[#c8102e] dark:text-slate-100 dark:group-hover:text-red-400"
                  >
                    {item.title}
                  </Link>
                  {item.commentary && (
                    <p className="mt-1.5 border-l-2 border-slate-300 pl-2.5 text-xs leading-relaxed text-slate-600 dark:border-slate-700 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        简评：
                      </span>
                      {item.commentary}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onToggleBookmark({
                      id: item.id,
                      title: item.title,
                      category: "科技 · AI",
                      url: item.url,
                      source: item.source,
                    })
                  }
                  className={`mt-1 shrink-0 p-1 transition-colors ${
                    saved
                      ? "text-[#c8102e]"
                      : "text-slate-300 hover:text-slate-600 dark:text-slate-600 dark:hover:text-slate-300"
                  }`}
                  aria-label="收藏"
                >
                  <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
