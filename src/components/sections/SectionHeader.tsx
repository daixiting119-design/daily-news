"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { SourceStatus } from "@/lib/types";

interface SectionHeaderProps {
  icon: React.ReactNode;
  title: string;
  ruleBadge: string;
  subtitle: string;
  sourceStatus: SourceStatus;
  fetchedFrom: string;
  accentClass: string;
  onViewAll?: () => void;
}

export function SectionHeader({
  icon,
  title,
  ruleBadge,
  subtitle,
  sourceStatus,
  fetchedFrom,
  accentClass,
  onViewAll,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-2 border-b border-stone-200/80 pb-4 dark:border-stone-800 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-stone-100 dark:bg-stone-800">
            {icon}
          </span>
          <h2 className="font-serif text-xl font-bold tracking-tight text-stone-900 dark:text-stone-50">
            {title}
          </h2>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${accentClass}`}
          >
            {ruleBadge}
          </span>
        </div>
        <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
          {subtitle}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <span
          title={`数据来源：${fetchedFrom}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1 text-[11px] text-stone-500 dark:bg-stone-800/80 dark:text-stone-400"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              sourceStatus === "live"
                ? "live-dot bg-emerald-500"
                : "bg-amber-500"
            }`}
          />
          {sourceStatus === "live" ? "实时抓取" : "精选缓存"}
        </span>

        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 transition-colors hover:text-stone-950 dark:text-stone-400 dark:hover:text-stone-100"
          >
            查看专版
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
