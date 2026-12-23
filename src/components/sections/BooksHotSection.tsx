"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bookmark, BookOpen, ChevronRight, TrendingUp } from "lucide-react";
import { buildArticleDetailHref } from "@/lib/detail";
import { BookHotItem, SourceStatus } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: BookHotItem[];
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

export function BooksHotSection({
  items,
  monthLabel,
  sourceStatus,
  fetchedFrom,
  compact = false,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const list = compact ? items.slice(0, 6) : items.slice(0, 10);

  return (
    <section>
      <SectionHeader
        title="热门图书"
        ruleBadge={`${monthLabel} · 豆瓣每月热门`}
        subtitle="实时同步豆瓣官方「每月热门图书榜」，呈现当月最受读者热议的高分好书"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        onViewAll={onViewAll}
      />

      {list.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          暂无匹配的当月热门图书
        </p>
      ) : (
        <ol className="mt-2 grid grid-cols-1 gap-x-8 divide-y divide-slate-200 dark:divide-slate-800 md:grid-cols-2 md:divide-y-0">
          {list.map((book, idx) => {
            const rank = book.rank || idx + 1;
            const saved = bookmarks.has(book.id);
            const detailHref = buildArticleDetailHref("books", book.id, {
              title: book.title,
              url: book.url,
              source: "豆瓣每月热门图书榜",
            });
            const proxiedCover =
              book.coverUrl && !failedCovers[book.id]
                ? `/api/image?url=${encodeURIComponent(book.coverUrl)}&ref=${encodeURIComponent("https://book.douban.com/")}`
                : null;

            return (
              <li
                key={book.id}
                className="group flex items-start gap-3.5 py-4 md:border-b md:border-slate-200 md:dark:border-slate-800"
              >
                {/* Vertical Book Cover */}
                <Link
                  href={detailHref}
                  className="relative h-24 w-16 shrink-0 overflow-hidden border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900 sm:h-28 sm:w-20"
                >
                  {proxiedCover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={proxiedCover}
                      alt={book.title}
                      loading="lazy"
                      onError={() =>
                        setFailedCovers((prev) => ({ ...prev, [book.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-slate-400">
                      <BookOpen className="h-4 w-4" />
                      <span className="text-[10px]">图书</span>
                    </div>
                  )}
                  <span
                    className={`absolute left-0 top-0 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white ${
                      rank <= 3 ? "bg-[#c8102e]" : "bg-slate-900/85"
                    }`}
                  >
                    {String(rank).padStart(2, "0")}
                  </span>
                </Link>

                {/* Book Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={detailHref}
                      className="text-[15px] font-bold leading-snug text-slate-900 transition-colors hover:text-[#c8102e] dark:text-slate-100 dark:hover:text-red-400"
                    >
                      《{book.title}》
                    </Link>
                    {book.doubanScore > 0 && (
                      <span className="bg-emerald-700 px-1.5 py-0.5 font-mono text-[11px] font-bold leading-none text-white">
                        豆瓣 {book.doubanScore.toFixed(1)}
                      </span>
                    )}
                    {book.trend === "new" && (
                      <span className="border border-[#c8102e] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#c8102e] dark:border-red-400 dark:text-red-400">
                        新上榜
                      </span>
                    )}
                    {book.trend === "up" && (
                      <span className="inline-flex items-center gap-0.5 border border-emerald-600/50 px-1.5 py-0.5 text-[10px] font-medium leading-none text-emerald-700 dark:text-emerald-400">
                        <TrendingUp className="h-2.5 w-2.5" />
                        热度上升
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {book.author} · {book.publisher}
                    {book.pubDate ? ` · ${book.pubDate}` : ""}
                    {book.ratingCount > 0
                      ? ` · ${book.ratingCount.toLocaleString()} 人评价`
                      : ""}
                  </p>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {book.summary}
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {book.tags.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-500 dark:border-slate-700 dark:text-slate-400"
                        >
                          {t}
                        </span>
                      ))}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Link
                        href={detailHref}
                        className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-500 transition-colors hover:text-[#c8102e] dark:text-slate-400 dark:hover:text-red-400"
                      >
                        详情
                        <ChevronRight className="h-3 w-3" />
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleBookmark({
                            id: book.id,
                            title: `《${book.title}》`,
                            category: "热门图书",
                            url: book.url,
                            source: "豆瓣每月热门图书榜",
                          })
                        }
                        aria-label="收藏图书"
                        className={`p-1 transition-colors ${
                          saved
                            ? "text-[#c8102e] dark:text-red-400"
                            : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        }`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
