"use client";

import React from "react";
import { ArrowUpRight, Bookmark } from "lucide-react";
import { GlobalHotPostItem, SourceStatus } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: GlobalHotPostItem[];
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

export function GlobalHotSection({
  items,
  sourceStatus,
  fetchedFrom,
  compact = false,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  const top3 = items.slice(0, 3);

  return (
    <section>
      <SectionHeader
        title="全球热帖"
        ruleBadge="前三热帖 + 前三热评"
        subtitle="海外极客社区（Hacker News）今日最热 3 帖及高赞评论（中文译编）"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        onViewAll={compact ? onViewAll : undefined}
      />

      {top3.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          暂无匹配的全球热帖
        </p>
      ) : (
        <ol className="mt-2 divide-y divide-slate-200 dark:divide-slate-800">
          {top3.map((post, idx) => {
            const rank = idx + 1;
            const saved = bookmarks.has(post.id);
            const comments = post.topComments.slice(0, 3);

            return (
              <li key={post.id} className="py-4">
                {/* Headline Row */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-1 items-baseline gap-3">
                    <span className="shrink-0 font-mono text-sm font-bold text-[#c8102e] dark:text-red-400">
                      {String(rank).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={post.originalTitle}
                        className="text-[15px] font-bold leading-snug text-slate-950 transition-colors hover:text-[#c8102e] dark:text-white dark:hover:text-red-400"
                      >
                        {post.title}
                      </a>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 text-[11px] text-slate-400">
                    <span className="hidden font-mono sm:inline">
                      {post.points} 赞 · {post.commentCount} 评
                    </span>
                    <a
                      href={post.discussionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-slate-600 hover:text-[#c8102e] dark:text-slate-400"
                    >
                      讨论
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark({
                          id: post.id,
                          title: post.title,
                          category: "全球热帖 Top 3",
                          url: post.discussionUrl,
                          source: post.platform,
                        })
                      }
                      className={`p-0.5 transition-colors ${
                        saved
                          ? "text-[#c8102e]"
                          : "text-slate-300 hover:text-slate-600 dark:text-slate-600"
                      }`}
                      aria-label="收藏"
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`}
                      />
                    </button>
                  </div>
                </div>

                {/* Compact Top 3 Comments */}
                {comments.length > 0 && (
                  <ul className="mt-2.5 ml-7 space-y-1.5 border-l-2 border-slate-200 pl-3 dark:border-slate-800">
                    {comments.map((comment, cIdx) => (
                      <li
                        key={comment.id}
                        className="text-xs leading-relaxed text-slate-600 dark:text-slate-400"
                      >
                        <span className="mr-1.5 font-semibold text-slate-800 dark:text-slate-200">
                          热评{cIdx + 1}（@{comment.author}）：
                        </span>
                        <span>{comment.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
