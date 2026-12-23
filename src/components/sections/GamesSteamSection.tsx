"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Bookmark, ChevronRight, Gamepad2 } from "lucide-react";
import { buildArticleDetailHref } from "@/lib/detail";
import { SourceStatus, SteamGameItem } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  items: SteamGameItem[];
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

function getReviewBadgeStyle(percent: number): string {
  if (percent >= 90) {
    return "bg-emerald-700 text-white";
  }
  if (percent >= 75) {
    return "bg-sky-700 text-white";
  }
  if (percent >= 60) {
    return "bg-amber-600 text-white";
  }
  return "bg-slate-700 text-white";
}

export function GamesSteamSection({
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
  const list = compact ? items.slice(0, 6) : items.slice(0, 8);

  return (
    <section>
      <SectionHeader
        title="热门游戏"
        ruleBadge={`${monthLabel} · Steam 当月热门`}
        subtitle="实时同步 Steam 当月发售热门游戏，呈现玩家好评率、评测热度、国区价格与中文简介"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        onViewAll={onViewAll}
      />

      {list.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          暂无匹配的当月 Steam 热门游戏
        </p>
      ) : (
        <ol className="mt-2 grid grid-cols-1 gap-x-8 divide-y divide-slate-200 dark:divide-slate-800 md:grid-cols-2 md:divide-y-0">
          {list.map((game, idx) => {
            const rank = game.rank || idx + 1;
            const saved = bookmarks.has(game.id);
            const detailHref = buildArticleDetailHref("games", game.id, {
              title: game.title,
              url: game.url,
              source: "Steam 当月热门",
            });
            const proxiedCover =
              game.coverUrl && !failedCovers[game.id]
                ? `/api/image?url=${encodeURIComponent(game.coverUrl)}&ref=${encodeURIComponent("https://store.steampowered.com/")}`
                : null;

            return (
              <li
                key={game.id}
                className="group flex flex-col gap-3 py-4 sm:flex-row sm:items-start md:border-b md:border-slate-200 md:dark:border-slate-800"
              >
                {/* 16:9 Steam Header Art */}
                <Link
                  href={detailHref}
                  className="relative aspect-[460/215] w-full shrink-0 overflow-hidden border border-slate-200 bg-slate-900 dark:border-slate-800 sm:w-40"
                >
                  {proxiedCover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={proxiedCover}
                      alt={game.title}
                      loading="lazy"
                      onError={() =>
                        setFailedCovers((prev) => ({ ...prev, [game.id]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-slate-400">
                      <Gamepad2 className="h-5 w-5" />
                      <span className="text-[10px]">Steam</span>
                    </div>
                  )}
                  <span
                    className={`absolute left-0 top-0 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white ${
                      rank <= 3 ? "bg-[#c8102e]" : "bg-slate-900/85"
                    }`}
                  >
                    {String(rank).padStart(2, "0")}
                  </span>
                  {game.discountPercent && game.discountPercent > 0 && (
                    <span className="absolute bottom-1 right-1 bg-emerald-700 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white">
                      -{game.discountPercent}%
                    </span>
                  )}
                </Link>

                {/* Game Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={detailHref}
                      className="text-[15px] font-bold leading-snug text-slate-900 transition-colors hover:text-[#c8102e] dark:text-slate-100 dark:hover:text-red-400"
                    >
                      {game.title}
                    </Link>
                    <span
                      className={`px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none ${getReviewBadgeStyle(
                        game.positivePercent
                      )}`}
                    >
                      {game.reviewLabel}
                      {game.positivePercent > 0 ? ` ${game.positivePercent}%` : ""}
                    </span>
                  </div>

                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {game.releaseDate} 发售 · {game.developer}
                    {game.reviewCount > 0
                      ? ` · ${game.reviewCount.toLocaleString()} 篇评测`
                      : ""}
                  </p>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {game.summary}
                  </p>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="bg-slate-900 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white dark:bg-slate-200 dark:text-slate-950">
                        {game.priceText}
                      </span>
                      {game.originalPriceText && (
                        <span className="font-mono text-[11px] text-slate-400 line-through">
                          {game.originalPriceText}
                        </span>
                      )}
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
                            id: game.id,
                            title: game.title,
                            category: "热门游戏",
                            url: game.url,
                            source: "Steam 当月热门",
                          })
                        }
                        aria-label="收藏游戏"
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
