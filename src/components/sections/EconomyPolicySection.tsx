"use client";

import React from "react";
import { Bookmark, ExternalLink, FileText, Landmark } from "lucide-react";
import { EconomyPolicyItem, SourceStatus } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: EconomyPolicyItem[];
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

export function EconomyPolicySection({
  items,
  sourceStatus,
  fetchedFrom,
  compact = false,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  const displayItems = compact ? items.slice(0, 3) : items;

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-sm transition-colors dark:border-stone-800 dark:bg-[#15181d] sm:p-6">
      <SectionHeader
        icon={<Landmark className="h-4 w-4 text-amber-700 dark:text-amber-400" />}
        title="经济新闻"
        ruleBadge="国内重要文件"
        subtitle="汇总国务院、国家发改委、央行、财政部、商务部等国内重要经济政策文件"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        accentClass="bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60"
        onViewAll={compact ? onViewAll : undefined}
      />

      {displayItems.length === 0 ? (
        <p className="py-8 text-center text-sm text-stone-400">
          暂无匹配的国内重要经济文件
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          {displayItems.map((item) => {
            const saved = bookmarks.has(item.id);
            return (
              <article
                key={item.id}
                className="group relative overflow-hidden rounded-xl border border-amber-200/70 bg-gradient-to-br from-amber-50/40 via-white to-white p-4 transition-all hover:border-amber-300 dark:border-amber-900/40 dark:from-amber-950/15 dark:via-[#15181d] dark:to-[#15181d]"
              >
                <div className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-red-600 to-amber-500" />

                <div className="pl-2">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded bg-red-700 px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-red-800">
                      <FileText className="h-3 w-3" />
                      {item.authority}
                    </span>
                    <span className="rounded border border-amber-300/80 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      {item.docType}
                    </span>
                    <span className="ml-auto text-[11px] text-stone-400">
                      {item.source}
                    </span>
                  </div>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block font-serif text-[16px] font-bold leading-snug text-stone-900 transition-colors group-hover:text-red-700 dark:text-stone-100 dark:group-hover:text-amber-400"
                  >
                    {item.title}
                  </a>

                  <p className="mt-2 text-[13px] leading-relaxed text-stone-600 dark:text-stone-400">
                    {item.summary}
                  </p>

                  {item.keyPoints.length > 0 && (
                    <ul className="mt-2.5 space-y-1 rounded-lg bg-stone-50/90 px-3 py-2 text-xs text-stone-600 dark:bg-stone-900/60 dark:text-stone-300">
                      {item.keyPoints.map((pt, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600 dark:bg-amber-400" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="mt-3 flex items-center justify-between pt-1">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 hover:underline dark:text-amber-400"
                    >
                      查看政策原文
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark({
                          id: item.id,
                          title: item.title,
                          category: "经济 · 重磅文件",
                          url: item.url,
                          source: item.authority,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs transition-colors ${
                        saved
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                          : "text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
                      />
                      {saved ? "已收藏" : "收藏"}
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
