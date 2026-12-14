"use client";

import React from "react";
import { ArrowUpRight, Bookmark, MessageSquare } from "lucide-react";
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
        ruleBadge="热度前三帖子 + 前三热评（中译）"
        subtitle="实时精选海外极客社区（Hacker News）当日最热门 3 篇帖子及每帖最受关注的前 3 条评论"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        onViewAll={compact ? onViewAll : undefined}
      />

      {top3.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          暂无匹配的全球热帖
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {top3.map((post, idx) => {
            const rank = idx + 1;
            const saved = bookmarks.has(post.id);
            const comments = post.topComments.slice(0, 3);

            return (
              <article
                key={post.id}
                className="flex flex-col justify-between border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111622]"
              >
                <div>
                  {/* Post Rank & Metrics */}
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 text-[11px] dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="bg-[#c8102e] px-1.5 py-0.5 font-mono font-bold text-white">
                        TOP {rank}
                      </span>
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        {post.platform}
                      </span>
                    </div>
                    <span className="font-mono text-slate-400">
                      {post.points} 赞 · {post.commentCount} 评
                    </span>
                  </div>

                  {/* Translated Title */}
                  <a
                    href={post.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 block text-[15px] font-bold leading-snug text-slate-950 transition-colors hover:text-[#c8102e] dark:text-white dark:hover:text-red-400"
                  >
                    {post.title}
                  </a>

                  {post.originalTitle && post.originalTitle !== post.title && (
                    <p className="mt-1 line-clamp-1 text-[11px] text-slate-400">
                      原文：{post.originalTitle}
                    </p>
                  )}

                  {/* Top 3 Hot Comments */}
                  <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      <MessageSquare className="h-3.5 w-3.5 text-[#c8102e]" />
                      热门评论 Top {comments.length}
                    </div>

                    {comments.length === 0 ? (
                      <p className="text-xs text-slate-400">暂无热门评论</p>
                    ) : (
                      <ol className="space-y-2">
                        {comments.map((comment, cIdx) => (
                          <li
                            key={comment.id}
                            className="border-l-2 border-slate-200 bg-slate-50/80 px-2.5 py-2 text-xs leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300"
                          >
                            <div className="mb-0.5 flex items-center justify-between text-[10px] text-slate-400">
                              <span className="font-semibold text-slate-600 dark:text-slate-300">
                                #{cIdx + 1} @{comment.author}
                              </span>
                              {comment.replyCount > 0 && (
                                <span>{comment.replyCount} 条跟帖</span>
                              )}
                            </div>
                            <p className="line-clamp-3">{comment.text}</p>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </div>

                {/* Footer Links */}
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <a
                      href={post.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-medium text-slate-700 hover:text-[#c8102e] dark:text-slate-300"
                    >
                      原帖
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={post.discussionUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-slate-500 hover:text-[#c8102e] dark:text-slate-400"
                    >
                      讨论区
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>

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
