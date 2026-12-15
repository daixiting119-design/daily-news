"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, ChevronRight } from "lucide-react";
import { buildArticleDetailHref } from "@/lib/detail";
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
  const displayItems = compact ? items.slice(0, 4) : items;

  return (
    <section>
      <SectionHeader
        title="国内经济"
        ruleBadge="国内重要文件"
        subtitle="汇总国务院、国家发改委、中国人民银行、财政部、商务部等近期重要经济政策文件"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        onViewAll={compact ? onViewAll : undefined}
      />

      {displayItems.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          暂无匹配的国内重要经济文件
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-x-8 divide-y divide-slate-200 dark:divide-slate-800 md:grid-cols-2 md:divide-y-0">
          {displayItems.map((item) => {
            const saved = bookmarks.has(item.id);
            return (
              <article
                key={item.id}
                className="group border-b border-slate-200 py-4 dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="bg-slate-900 px-2 py-0.5 font-semibold text-white dark:bg-slate-200 dark:text-slate-950">
                      {item.authority}
                    </span>
                    <span className="font-medium text-[#c8102e] dark:text-red-400">
                      {item.docType}
                    </span>
                  </div>
                  <span className="text-slate-400">{item.source}</span>
                </div>

                <Link
                  href={buildArticleDetailHref("economy", item.id, {
                    title: item.title,
                    url: item.url,
                    source: item.authority,
                  })}
                  className="mt-2 block text-[15px] font-bold leading-snug text-slate-950 transition-colors group-hover:text-[#c8102e] dark:text-white dark:group-hover:text-red-400"
                >
                  {item.title}
                </Link>

                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.summary}
                </p>

                <div className="mt-2.5 flex items-center justify-between text-xs">
                  <Link
                    href={buildArticleDetailHref("economy", item.id, {
                      title: item.title,
                      url: item.url,
                      source: item.authority,
                    })}
                    className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-[#c8102e] dark:text-slate-300"
                  >
                    查看详情
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleBookmark({
                        id: item.id,
                        title: item.title,
                        category: "经济 · 重要文件",
                        url: item.url,
                        source: item.authority,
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
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
