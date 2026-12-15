"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, ChevronRight } from "lucide-react";
import { buildArticleDetailHref } from "@/lib/detail";
import { AestheticPaintingItem, SourceStatus } from "@/lib/types";
import { SectionHeader } from "./SectionHeader";

interface Props {
  painting: AestheticPaintingItem;
  sourceStatus: SourceStatus;
  fetchedFrom: string;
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

export function AestheticsSection({
  painting,
  sourceStatus,
  fetchedFrom,
  bookmarks,
  onToggleBookmark,
  onViewAll,
}: Props) {
  const saved = bookmarks.has(painting.id);

  return (
    <section>
      <SectionHeader
        title="审美积累"
        ruleBadge={`每日一画 · ${painting.totalChars} 字（≤500字）`}
        subtitle="每日推送一幅传世名画，附创作背景故事与构图色彩解析"
        sourceStatus={sourceStatus}
        fetchedFrom={fetchedFrom}
        onViewAll={onViewAll}
      />

      <article className="mt-4 grid grid-cols-1 gap-6 border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-[#111622] lg:grid-cols-12 lg:p-6">
        {/* Artwork Frame */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={painting.imageUrl}
              alt={`${painting.title} - ${painting.artist}`}
              className="max-h-[380px] w-full object-contain bg-slate-100 dark:bg-slate-950"
              loading="lazy"
              decoding="async"
            />
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-400">
            {painting.originalTitle} · 馆藏：{painting.museum}
          </p>
        </div>

        {/* Story & Analysis */}
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <Link
                  href={buildArticleDetailHref("aesthetics", painting.id, {
                    title: painting.title,
                    url: painting.sourceUrl,
                    source: painting.museum,
                  })}
                  className="block text-xl font-bold text-slate-950 transition-colors hover:text-[#c8102e] dark:text-white dark:hover:text-red-400 sm:text-2xl"
                >
                  {painting.title}
                </Link>
                <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {painting.artist} · {painting.year} · {painting.medium}
                </p>
              </div>
              <span className="border border-slate-300 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
                故事与解析 {painting.totalChars} 字
              </span>
            </div>

            <div className="mt-4 space-y-4 text-[14px] leading-relaxed text-slate-700 dark:text-slate-300">
              <div>
                <h4 className="mb-1 flex items-center gap-2 text-xs font-bold tracking-wider text-[#c8102e] uppercase dark:text-red-400">
                  <span className="inline-block h-2 w-2 bg-[#c8102e]" />
                  名画故事
                </h4>
                <p>{painting.story}</p>
              </div>

              <div>
                <h4 className="mb-1 flex items-center gap-2 text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-slate-200">
                  <span className="inline-block h-2 w-2 bg-slate-900 dark:bg-slate-200" />
                  审美解析
                </h4>
                <p>{painting.analysis}</p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
            <Link
              href={buildArticleDetailHref("aesthetics", painting.id, {
                title: painting.title,
                url: painting.sourceUrl,
                source: painting.museum,
              })}
              className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-[#c8102e] dark:text-slate-300"
            >
              进入名画高清赏析
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={() =>
                onToggleBookmark({
                  id: painting.id,
                  title: `【每日名画】${painting.title} · ${painting.artist}`,
                  category: "审美积累",
                  url: painting.sourceUrl,
                  source: painting.museum,
                })
              }
              className={`inline-flex items-center gap-1 transition-colors ${
                saved
                  ? "text-[#c8102e]"
                  : "text-slate-500 hover:text-slate-900 dark:text-slate-400"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} />
              {saved ? "已收藏名画" : "收藏名画"}
            </button>
          </div>
        </div>
      </article>
    </section>
  );
}
