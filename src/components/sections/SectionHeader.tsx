"use client";

import React from "react";
import { ChevronRight } from "lucide-react";
import { SourceStatus } from "@/lib/types";

interface SectionHeaderProps {
  title: string;
  ruleBadge: string;
  subtitle?: string;
  sourceStatus: SourceStatus;
  fetchedFrom: string;
  onViewAll?: () => void;
}

export function SectionHeader({
  title,
  ruleBadge,
  subtitle,
  sourceStatus,
  fetchedFrom,
  onViewAll,
}: SectionHeaderProps) {
  return (
    <div className="border-t-2 border-slate-900 pt-3 pb-3 dark:border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <span className="inline-block h-4 w-1 bg-[#c8102e]" />
          <h2 className="text-lg font-bold tracking-tight text-slate-950 dark:text-white sm:text-xl">
            {title}
          </h2>
          <span className="text-xs font-medium text-[#c8102e] dark:text-red-400">
            {ruleBadge}
          </span>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-400 dark:text-slate-500">
          <span title={`数据来源：${fetchedFrom}`} className="inline-flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                sourceStatus === "live"
                  ? "live-dot bg-emerald-600"
                  : "bg-amber-500"
              }`}
            />
            {sourceStatus === "live" ? "实时" : "精选"}
          </span>

          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-0.5 font-medium text-slate-600 transition-colors hover:text-[#c8102e] dark:text-slate-400 dark:hover:text-red-400"
            >
              专版
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {subtitle && (
        <p className="mt-1 pl-4 text-xs text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>
      )}
    </div>
  );
}
