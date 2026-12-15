"use client";

import React, { useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";

interface Props {
  videoId: string;
  title: string;
  autoplay?: boolean;
  compact?: boolean;
}

export function YoutubeEmbedPlayer({
  videoId,
  title,
  autoplay = false,
  compact = false,
}: Props) {
  const [useNoCookie, setUseNoCookie] = useState(false);

  const host = useNoCookie
    ? "https://www.youtube-nocookie.com"
    : "https://www.youtube.com";
  const src = `${host}/embed/${encodeURIComponent(videoId)}?playsinline=1&rel=0&modestbranding=1${
    autoplay ? "&autoplay=1" : ""
  }`;

  return (
    <div className="w-full">
      <div className="aspect-video w-full bg-black">
        <iframe
          key={`${useNoCookie ? "nc" : "std"}-${videoId}`}
          className="h-full w-full border-0"
          src={src}
          title={title}
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>

      <div
        className={`flex items-center justify-between border-t border-slate-200 bg-slate-50 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-[#0e131d] dark:text-slate-400 ${
          compact ? "px-2.5 py-1.5" : "px-3 py-2"
        }`}
      >
        <button
          type="button"
          onClick={() => setUseNoCookie((prev) => !prev)}
          className="inline-flex items-center gap-1 font-medium text-slate-600 transition-colors hover:text-[#c8102e] dark:text-slate-300 dark:hover:text-red-400"
          title="如遇播放器配置错误或网络限制，可切换无 Cookie 备用线路"
        >
          <RefreshCw className="h-3 w-3" />
          {useNoCookie ? "切回标准 YouTube 线路" : "无法播放？切无Cookie线路"}
        </button>

        <a
          href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 text-slate-500 transition-colors hover:text-[#c8102e] dark:text-slate-400"
        >
          YouTube 原站打开
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
