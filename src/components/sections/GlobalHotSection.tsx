"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bookmark, ChevronDown, ChevronRight, ChevronUp, Languages } from "lucide-react";
import { buildArticleDetailHref } from "@/lib/detail";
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

function formatPoints(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}万`;
  return String(n);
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
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [showOriginalMap, setShowOriginalMap] = useState<Record<string, boolean>>({});

  const toggleComments = (id: string) => {
    setExpandedComments((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleOriginal = (id: string) => {
    setShowOriginalMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const activePlatform = top3[0]?.platform === "Reddit" ? "Reddit" : "Bluesky";

  return (
    <section>
      <SectionHeader
        title="全球热帖"
        ruleBadge={`${activePlatform} 前三帖 + 前三神评`}
        subtitle={`聚焦 ${activePlatform} 全球当日最热 3 条公共讨论，附中文译编与中英对照切换`}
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
            const isCommentsOpen = !compact || Boolean(expandedComments[post.id]);
            const showOriginal = Boolean(showOriginalMap[post.id]);
            const detailHref = buildArticleDetailHref("global", post.id, {
              title: post.title,
              url: post.discussionUrl,
              source: post.platform,
            });

            return (
              <li key={post.id} className="py-4">
                <div className="flex items-start gap-2.5 sm:gap-3">
                  <span className="mt-0.5 shrink-0 font-mono text-sm font-bold text-[#c8102e] dark:text-red-400">
                    {String(rank).padStart(2, "0")}
                  </span>

                  <div className="min-w-0 flex-1">
                    {/* Responsive meta + actions bar: wraps cleanly on small screens without squeezing the headline */}
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="max-w-[180px] truncate bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white dark:bg-slate-200 dark:text-slate-950 sm:max-w-none">
                          {post.subreddit || post.platform}
                        </span>
                        <span className="shrink-0 font-mono">
                          {formatPoints(post.points)} 赞 · {post.commentCount} 评
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 text-[11px] text-slate-400">
                        <button
                          type="button"
                          onClick={() => toggleOriginal(post.id)}
                          className={`inline-flex items-center gap-0.5 border px-1.5 py-0.5 text-[10px] transition-colors ${
                            showOriginal
                              ? "border-[#c8102e] text-[#c8102e]"
                              : "border-slate-200 text-slate-500 hover:border-slate-400 dark:border-slate-700 dark:text-slate-400"
                          }`}
                          title="切换英文原文 / 中文翻译"
                        >
                          <Languages className="h-3 w-3" />
                          {showOriginal ? "看译文" : "原文"}
                        </button>

                        <Link
                          href={detailHref}
                          className="inline-flex items-center gap-0.5 text-slate-600 hover:text-[#c8102e] dark:text-slate-400"
                          title="站内查看全文与评论"
                        >
                          详情
                          <ChevronRight className="h-3 w-3" />
                        </Link>

                        <button
                          type="button"
                          onClick={() =>
                            onToggleBookmark({
                              id: post.id,
                              title: post.title,
                              category: `全球热帖 · ${post.subreddit || post.platform}`,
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

                    <Link
                      href={detailHref}
                      className="block break-words [overflow-wrap:anywhere] text-[15px] font-bold leading-snug text-slate-950 transition-colors hover:text-[#c8102e] dark:text-white dark:hover:text-red-400"
                    >
                      {showOriginal ? post.originalTitle : post.title}
                    </Link>

                    {post.plainSummary && (
                      <p className="mt-1.5 break-words [overflow-wrap:anywhere] border-l-2 border-[#c8102e] bg-slate-50 px-2.5 py-1.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
                        <span className="mr-1 font-semibold text-[#c8102e] dark:text-red-400">
                          导读：
                        </span>
                        {post.plainSummary}
                      </p>
                    )}

                    {/* Collapsible Top 3 Comments on homepage; expanded on dedicated tab */}
                    {comments.length > 0 && (
                      <div className="mt-2.5">
                        {compact && (
                          <button
                            type="button"
                            onClick={() => toggleComments(post.id)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 transition-colors hover:text-[#c8102e] dark:text-slate-400 dark:hover:text-red-400"
                          >
                            {isCommentsOpen ? (
                              <>
                                收起前 {comments.length} 条神评
                                <ChevronUp className="h-3.5 w-3.5" />
                              </>
                            ) : (
                              <>
                                查看前 {comments.length} 条神评
                                <ChevronDown className="h-3.5 w-3.5" />
                              </>
                            )}
                          </button>
                        )}

                        {isCommentsOpen && (
                          <ul className="mt-2 space-y-1.5 border-l-2 border-slate-200 pl-3 dark:border-slate-800">
                            {comments.map((comment, cIdx) => (
                              <li
                                key={comment.id}
                                className="break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-slate-600 dark:text-slate-400"
                              >
                                <span className="mr-1.5 font-semibold text-slate-800 dark:text-slate-200">
                                  神评{cIdx + 1}（@{comment.author}
                                  {comment.score ? ` · ${formatPoints(comment.score)}赞` : ""}）：
                                </span>
                                <span>
                                  {showOriginal && comment.originalText
                                    ? comment.originalText
                                    : comment.text}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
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
