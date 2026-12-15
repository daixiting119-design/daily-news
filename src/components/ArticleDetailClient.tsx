"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  ChevronRight,
  Languages,
  Loader2,
  Moon,
  Music2,
  Pause,
  Play,
  Sun,
  Youtube,
} from "lucide-react";
import {
  buildArticleDetailHref,
  FEED_CACHE_KEY,
  findItemInFeed,
} from "@/lib/detail";
import { YoutubeEmbedPlayer } from "./YoutubeEmbedPlayer";
import {
  AestheticPaintingItem,
  DailyFeedPayload,
  EconomyPolicyItem,
  GlobalHotComment,
  GlobalHotPostItem,
  GlobalVideoItem,
  MovieMediaItem,
  MusicReleaseItem,
  NewsCategoryId,
  TechNewsItem,
  WeiboHotItem,
} from "@/lib/types";

interface RelatedStory {
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
}

interface ArticleApiPayload {
  ok: boolean;
  mode: string;
  paragraphs: string[];
  originalParagraphs?: string[];
  images: string[];
  comments?: GlobalHotComment[];
  externalCard?: { title: string; description: string; url: string };
  relatedStories?: RelatedStory[];
  eventDigest?: string;
  lyrics?: string[];
  sourceTitle?: string;
}

interface SavedBookmark {
  id: string;
  title: string;
  category: string;
  url: string;
  source: string;
  savedAt: string;
  categoryId?: NewsCategoryId;
}

const BOOKMARKS_KEY = "daily-news-pulse:bookmarks";
const THEME_KEY = "daily-news-pulse:theme";

const CATEGORY_LABELS: Record<NewsCategoryId, string> = {
  tech: "科技前沿",
  weibo: "微博热搜",
  global: "全球热帖",
  videos: "全球热门视频",
  economy: "国内经济",
  music: "音乐新声",
  movies: "当月影视",
  aesthetics: "审美积累",
};

interface Props {
  categoryParam: string;
  idParam: string;
  titleParam: string;
  urlParam: string;
  sourceParam: string;
  initialFeed: DailyFeedPayload;
}

export function ArticleDetailClient({
  categoryParam,
  idParam,
  titleParam,
  urlParam,
  sourceParam,
  initialFeed,
}: Props) {
  const [feed, setFeed] = useState<DailyFeedPayload>(initialFeed);
  const [darkMode, setDarkMode] = useState(false);
  const [savedItems, setSavedItems] = useState<SavedBookmark[]>([]);
  const [showOriginal, setShowOriginal] = useState(false);
  const [articleLoading, setArticleLoading] = useState(true);
  const [articleData, setArticleData] = useState<ArticleApiPayload | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Music inline playback inside detail page
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicLoading, setMusicLoading] = useState(false);
  const [musicMode, setMusicMode] = useState<"audio" | "netease_embed" | "youtube">("audio");
  const [youtubeId, setYoutubeId] = useState<string | null>(null);
  const [neteaseEmbedId, setNeteaseEmbedId] = useState<string | null>(null);
  const [musicLabel, setMusicLabel] = useState("网易云音乐 · 完整版");

  // Hydrate theme, bookmarks & latest client-side feed snapshot from storage
  useEffect(() => {
    try {
      const storedTheme = localStorage.getItem(THEME_KEY);
      if (storedTheme === "dark") {
        setDarkMode(true);
        document.documentElement.classList.add("dark");
      }
      const storedBm = localStorage.getItem(BOOKMARKS_KEY);
      if (storedBm) setSavedItems(JSON.parse(storedBm));

      const cachedFeedRaw = sessionStorage.getItem(FEED_CACHE_KEY);
      if (cachedFeedRaw) {
        const parsed = JSON.parse(cachedFeedRaw) as DailyFeedPayload;
        if (parsed?.categories) {
          setFeed(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Resolve item from current feed; if not found (e.g. cold new-tab open), sync /api/news once
  const found = useMemo(
    () => findItemInFeed(feed, idParam, categoryParam),
    [feed, idParam, categoryParam]
  );

  useEffect(() => {
    if (found) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/news");
        if (!res.ok) return;
        const live = (await res.json()) as DailyFeedPayload;
        if (!cancelled && live?.categories) {
          setFeed(live);
        }
      } catch {
        // fallback gracefully to query params
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [found]);

  const activeCategory: NewsCategoryId =
    found?.category ||
    (([
      "tech",
      "weibo",
      "global",
      "videos",
      "economy",
      "music",
      "movies",
      "aesthetics",
    ].includes(categoryParam)
      ? categoryParam
      : "tech") as NewsCategoryId);

  const item = found?.item as
    | TechNewsItem
    | WeiboHotItem
    | GlobalHotPostItem
    | GlobalVideoItem
    | EconomyPolicyItem
    | MusicReleaseItem
    | MovieMediaItem
    | AestheticPaintingItem
    | undefined;

  // Derive normalized view fields even when opened from a related story link
  const resolvedTitle =
    (item && "title" in item ? item.title : "") || titleParam || "新闻详情";
  const resolvedUrl =
    (item && "discussionUrl" in item
      ? item.discussionUrl
      : item && "relatedNewsUrl" in item && item.relatedNewsUrl
        ? item.relatedNewsUrl
        : item && "sourceUrl" in item
          ? item.sourceUrl
          : item && "url" in item
            ? item.url
            : "") || urlParam;
  const resolvedSource =
    (item && "source" in item
      ? item.source
      : item && "platform" in item
        ? item.platform
        : item && "museum" in item
          ? item.museum
          : "") ||
    sourceParam ||
    CATEGORY_LABELS[activeCategory];

  const resolvedSummary =
    item && "summary" in item
      ? item.summary
      : item && "plainSummary" in item
        ? item.plainSummary
        : item && "story" in item
          ? item.story
          : "";

  const neteaseId =
    activeCategory === "music" && item && "neteaseId" in item
      ? item.neteaseId || ""
      : "";

  // Fetch full article content / thread / lyrics / related stories in-site
  useEffect(() => {
    let cancelled = false;
    if (activeCategory === "aesthetics" && item) {
      setArticleLoading(false);
      return;
    }

    setArticleLoading(true);
    setArticleData(null);
    setBrokenImages({});

    const params = new URLSearchParams({
      c: activeCategory,
      id: idParam,
      title:
        activeCategory === "videos" && item && "trendKeyword" in item
          ? item.trendKeyword || resolvedTitle
          : resolvedTitle,
    });
    if (resolvedUrl) params.set("url", resolvedUrl);
    if (resolvedSummary) params.set("summary", resolvedSummary.slice(0, 260));
    if (neteaseId) params.set("neteaseId", neteaseId);

    (async () => {
      try {
        const res = await fetch(`/api/article?${params.toString()}`);
        if (!res.ok) return;
        const json = (await res.json()) as ArticleApiPayload;
        if (!cancelled) {
          setArticleData(json);
        }
      } catch {
        // keep summary fallback
      } finally {
        if (!cancelled) setArticleLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeCategory, idParam, resolvedTitle, resolvedUrl, resolvedSummary, neteaseId, item]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2400);
  };

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add("dark");
        localStorage.setItem(THEME_KEY, "dark");
      } else {
        document.documentElement.classList.remove("dark");
        localStorage.setItem(THEME_KEY, "light");
      }
      return next;
    });
  };

  const isSaved = savedItems.some((b) => b.id === idParam);
  const toggleBookmark = () => {
    setSavedItems((prev) => {
      const exists = prev.some((x) => x.id === idParam);
      const next = exists
        ? prev.filter((x) => x.id !== idParam)
        : [
            {
              id: idParam,
              title: resolvedTitle,
              category: CATEGORY_LABELS[activeCategory],
              url: resolvedUrl,
              source: resolvedSource,
              savedAt: new Date().toISOString(),
              categoryId: activeCategory,
            },
            ...prev,
          ];
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      showToast(exists ? "已取消收藏" : "已加入站内收藏");
      return next;
    });
  };

  // Synchronous MP3 / YouTube playback for Music detail
  const handleMusicPlay = async (prefer: "netease" | "youtube" = "netease") => {
    if (activeCategory !== "music" || !item || !("artist" in item)) return;
    const track = item as MusicReleaseItem;

    if (prefer === "netease" && musicMode === "audio" && audioRef.current?.src) {
      if (musicPlaying) {
        audioRef.current.pause();
        setMusicPlaying(false);
      } else {
        audioRef.current.play().catch(() => undefined);
        setMusicPlaying(true);
      }
      return;
    }

    if (prefer === "netease" && track.neteaseId) {
      const streamUrl = `/api/music/stream?id=${encodeURIComponent(track.neteaseId)}`;
      setMusicMode("audio");
      setYoutubeId(null);
      setNeteaseEmbedId(null);
      setMusicLabel("网易云音乐 · 完整版");
      setMusicLoading(true);
      if (audioRef.current) {
        audioRef.current.src = streamUrl;
        audioRef.current.load();
        audioRef.current
          .play()
          .then(() => {
            setMusicPlaying(true);
            setMusicLoading(false);
          })
          .catch(() => {
            setMusicLoading(false);
            setMusicPlaying(false);
            setMusicMode("netease_embed");
            setNeteaseEmbedId(track.neteaseId || null);
          });
      }
      return;
    }

    if (prefer === "youtube" && track.youtubeVideoId) {
      audioRef.current?.pause();
      setMusicPlaying(false);
      setNeteaseEmbedId(null);
      setMusicMode("youtube");
      setYoutubeId(track.youtubeVideoId);
      setMusicLabel("YouTube 完整版");
      return;
    }

    setMusicLoading(true);
    try {
      const params = new URLSearchParams({
        q: `${track.artist} ${track.title.replace(/[《》]/g, "")}`.trim(),
        prefer,
      });
      if (track.neteaseId) params.set("id", track.neteaseId);

      const res = await fetch(`/api/music/play?${params.toString()}`);
      if (!res.ok) {
        showToast("未找到可播放的 YouTube 音源");
        return;
      }
      const data = (await res.json()) as {
        mode?: string;
        videoId?: string;
        neteaseId?: string;
        source?: string;
      };
      if (data.mode === "youtube" && data.videoId) {
        audioRef.current?.pause();
        setMusicPlaying(false);
        setNeteaseEmbedId(null);
        setMusicMode("youtube");
        setYoutubeId(data.videoId);
        setMusicLabel(data.source || "YouTube 完整版");
      } else if (data.mode === "netease_embed" && data.neteaseId) {
        audioRef.current?.pause();
        setMusicPlaying(false);
        setYoutubeId(null);
        setMusicMode("netease_embed");
        setNeteaseEmbedId(data.neteaseId);
        setMusicLabel(data.source || "网易云音乐 · 官方播放器");
      }
    } finally {
      setMusicLoading(false);
    }
  };

  // Sibling items from the same category for effortless in-site reading
  const siblings = useMemo(() => {
    if (activeCategory === "tech") {
      return feed.categories.tech.items
        .filter((x) => x.id !== idParam)
        .slice(0, 4)
        .map((x) => ({
          id: x.id,
          title: x.title,
          meta: x.source,
          href: buildArticleDetailHref("tech", x.id, {
            title: x.title,
            url: x.url,
            source: x.source,
          }),
        }));
    }
    if (activeCategory === "weibo") {
      return feed.categories.weibo.items
        .filter((x) => x.id !== idParam)
        .slice(0, 5)
        .map((x) => ({
          id: x.id,
          title: `#${x.rank} ${x.title}`,
          meta: `${x.category} · ${x.heat}`,
          href: buildArticleDetailHref("weibo", x.id, {
            title: x.title,
            url: x.url,
            source: x.source,
          }),
        }));
    }
    if (activeCategory === "global") {
      return feed.categories.global.items
        .filter((x) => x.id !== idParam)
        .slice(0, 3)
        .map((x) => ({
          id: x.id,
          title: x.title,
          meta: `${x.platform} · ${x.points} 赞`,
          href: buildArticleDetailHref("global", x.id, {
            title: x.title,
            url: x.discussionUrl,
            source: x.platform,
          }),
        }));
    }
    if (activeCategory === "videos") {
      return (feed.categories.videos?.items ?? [])
        .filter((x) => x.id !== idParam)
        .slice(0, 4)
        .map((x) => ({
          id: x.id,
          title: x.title,
          meta: `${x.trendKeyword} · ${x.viewCount}`,
          href: buildArticleDetailHref("videos", x.id, {
            title: x.title,
            url: x.relatedNewsUrl || x.url,
            source: x.source,
          }),
        }));
    }
    if (activeCategory === "economy") {
      return feed.categories.economy.items
        .filter((x) => x.id !== idParam)
        .slice(0, 4)
        .map((x) => ({
          id: x.id,
          title: x.title,
          meta: `${x.authority} · ${x.docType}`,
          href: buildArticleDetailHref("economy", x.id, {
            title: x.title,
            url: x.url,
            source: x.authority,
          }),
        }));
    }
    if (activeCategory === "movies") {
      return feed.categories.movies.allTop5
        .filter((x) => x.id !== idParam)
        .slice(0, 4)
        .map((x) => ({
          id: x.id,
          title: `《${x.title}》`,
          meta: `豆瓣 ${x.doubanScore.toFixed(1)} · ${x.mediaType}`,
          href: buildArticleDetailHref("movies", x.id, {
            title: x.title,
            url: x.url,
            source: "豆瓣评分榜",
          }),
        }));
    }
    return [];
  }, [activeCategory, feed, idParam]);

  const techItem = activeCategory === "tech" && item && "commentary" in item ? (item as TechNewsItem) : null;
  const weiboItem = activeCategory === "weibo" && item && "heat" in item ? (item as WeiboHotItem) : null;
  const globalItem = activeCategory === "global" && item && "topComments" in item ? (item as GlobalHotPostItem) : null;
  const videoItem = activeCategory === "videos" && item && "videoId" in item ? (item as GlobalVideoItem) : null;
  const econItem = activeCategory === "economy" && item && "authority" in item ? (item as EconomyPolicyItem) : null;
  const movieItem = activeCategory === "movies" && item && "doubanScore" in item ? (item as MovieMediaItem) : null;
  const musicItem = activeCategory === "music" && item && "artist" in item ? (item as MusicReleaseItem) : null;
  const artItem = activeCategory === "aesthetics" && item && "museum" in item ? (item as AestheticPaintingItem) : null;

  const detailComments: GlobalHotComment[] =
    articleData?.comments && articleData.comments.length > 0
      ? articleData.comments
      : globalItem?.topComments ?? [];

  const bodyParagraphs =
    articleData?.paragraphs && articleData.paragraphs.length > 0
      ? showOriginal && articleData.originalParagraphs?.length
        ? articleData.originalParagraphs
        : articleData.paragraphs
      : resolvedSummary
        ? [resolvedSummary]
        : [];

  return (
    <div className="min-h-screen bg-white pb-16 text-slate-900 dark:bg-[#0a0d14] dark:text-slate-100">
      <audio
        ref={audioRef}
        className="hidden"
        preload="none"
        onEnded={() => setMusicPlaying(false)}
      />

      {/* Editorial Top Accent Bar & Masthead (Consistent with Homepage) */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0a0d14]/95">
        <div className="h-0.5 w-full bg-[#c8102e]" />
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              scroll={false}
              className="inline-flex shrink-0 items-center gap-1.5 border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 transition-colors hover:border-[#c8102e] hover:text-[#c8102e] dark:border-slate-700 dark:text-slate-200 dark:hover:border-red-400 dark:hover:text-red-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回今日速递
            </Link>

            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
              <span className="font-bold tracking-tight text-slate-900 dark:text-white">
                每日速递 · DAILY PULSE
              </span>
              <span>/</span>
              <span className="text-[#c8102e] dark:text-red-400">
                {CATEGORY_LABELS[activeCategory]}
              </span>
              <span>·</span>
              <span>{feed.edition}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleBookmark}
              className={`inline-flex items-center gap-1 border px-2.5 py-1 text-xs font-medium transition-colors ${
                isSaved
                  ? "border-[#c8102e] text-[#c8102e] dark:text-red-400"
                  : "border-slate-300 text-slate-600 hover:border-slate-500 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
              {isSaved ? "已收藏" : "收藏"}
            </button>

            <button
              type="button"
              onClick={toggleDarkMode}
              className="border border-slate-200 p-1.5 text-slate-600 transition-colors hover:border-slate-400 dark:border-slate-800 dark:text-slate-300"
              aria-label="切换深浅色主题"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Editorial Detail Article */}
      <main className="mx-auto max-w-4xl px-4 pt-8 sm:px-6">
        {/* Kicker */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="border-l-2 border-[#c8102e] pl-2 font-bold tracking-wider text-[#c8102e] uppercase dark:text-red-400">
            {CATEGORY_LABELS[activeCategory]}
          </span>
          {techItem?.tags?.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            >
              {tag}
            </span>
          ))}
          {weiboItem && (
            <span className="bg-[#c8102e] px-2 py-0.5 text-[11px] font-bold text-white">
              热搜第 {weiboItem.rank} 名 · {weiboItem.heat}
            </span>
          )}
          {econItem && (
            <span className="bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-slate-200 dark:text-slate-950">
              {econItem.authority} · {econItem.docType}
            </span>
          )}
          {movieItem && (
            <span className="bg-emerald-700 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
              豆瓣 {movieItem.doubanScore.toFixed(1)} · {movieItem.mediaType}
            </span>
          )}
        </div>

        {/* Headline */}
        <h1 className="mt-3 text-2xl font-bold leading-snug tracking-tight text-slate-950 dark:text-white sm:text-3xl">
          {showOriginal && globalItem?.originalTitle
            ? globalItem.originalTitle
            : movieItem
              ? `《${resolvedTitle}》`
              : resolvedTitle}
        </h1>

        {/* Sub-metadata Hairline Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-y border-slate-200 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-3">
            <span>来源：{resolvedSource}</span>
            <span>·</span>
            <span>{feed.displayDate}</span>
            {globalItem && (
              <>
                <span>·</span>
                <span className="font-mono">
                  {globalItem.points.toLocaleString()} 赞 · {globalItem.commentCount} 评
                </span>
              </>
            )}
            {movieItem && (
              <>
                <span>·</span>
                <span>
                  {movieItem.releaseMonth} · {movieItem.directorOrStudio}
                </span>
              </>
            )}
          </div>

          {(globalItem ||
            articleData?.originalParagraphs?.length ||
            detailComments.some((c) => Boolean(c.originalText))) && (
            <button
              type="button"
              onClick={() => setShowOriginal((prev) => !prev)}
              className={`inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                showOriginal
                  ? "border-[#c8102e] text-[#c8102e]"
                  : "border-slate-300 text-slate-600 hover:border-slate-500 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              {showOriginal ? "切回中文译文" : "查看英文原文"}
            </button>
          )}
        </div>

        {/* Category-specific Editorial Highlights */}
        {techItem?.commentary && (
          <section className="mt-6 border-l-2 border-[#c8102e] bg-slate-50 px-4 py-3.5 dark:bg-slate-900/70">
            <h2 className="text-xs font-bold tracking-wider text-[#c8102e] uppercase dark:text-red-400">
              AI 大白话简评
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {techItem.commentary}
            </p>
          </section>
        )}

          {globalItem?.plainSummary && (
          <section className="mt-6 border-l-2 border-[#c8102e] bg-slate-50 px-4 py-3.5 dark:bg-slate-900/70">
            <h2 className="text-xs font-bold tracking-wider text-[#c8102e] uppercase dark:text-red-400">
              帖子信息与导读
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {globalItem.plainSummary}
            </p>
          </section>
        )}

        {videoItem && (
          <section className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="bg-slate-900 px-2 py-0.5 font-semibold text-white dark:bg-slate-200 dark:text-slate-950">
                {videoItem.trendRegion}
              </span>
              <span className="border border-[#c8102e] px-2 py-0.5 font-semibold text-[#c8102e] dark:text-red-400">
                热搜关键词：{videoItem.trendKeyword} · {videoItem.searchHeat}
              </span>
              <span className="font-mono text-slate-500">
                {videoItem.channel} · {videoItem.viewCount} · {videoItem.duration}
              </span>
            </div>

            <div className="overflow-hidden border border-slate-200 bg-black dark:border-slate-800">
              <YoutubeEmbedPlayer
                videoId={videoItem.videoId}
                title={videoItem.title}
                autoplay={false}
              />
            </div>

            {videoItem.highlightSummary && (
              <div className="border-l-2 border-[#c8102e] bg-slate-50 px-4 py-3.5 dark:bg-slate-900/70">
                <h2 className="text-xs font-bold tracking-wider text-[#c8102e] uppercase dark:text-red-400">
                  视频与热词看点摘要
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                  {videoItem.highlightSummary}
                </p>
              </div>
            )}
          </section>
        )}

        {econItem && econItem.keyPoints.length > 0 && (
          <section className="mt-6 border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#111622]">
            <h2 className="text-xs font-bold tracking-wider text-[#c8102e] uppercase dark:text-red-400">
              政策核心要点
            </h2>
            <ul className="mt-2.5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
              {econItem.keyPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 bg-[#c8102e]" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {movieItem && movieItem.posterUrl && !brokenImages[movieItem.posterUrl] && (
          <section className="mt-6 flex flex-col gap-5 border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-[#111622] sm:flex-row sm:items-start">
            <div className="w-32 shrink-0 overflow-hidden border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/image?url=${encodeURIComponent(movieItem.posterUrl)}&ref=${encodeURIComponent("https://movie.douban.com/")}`}
                alt={`${movieItem.title} 海报`}
                className="aspect-[2/3] w-full object-cover"
                onError={() =>
                  setBrokenImages((prev) => ({
                    ...prev,
                    [movieItem.posterUrl!]: true,
                  }))
                }
              />
            </div>
            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <p className="text-sm font-bold text-slate-950 dark:text-white">
                豆瓣评分 {movieItem.doubanScore.toFixed(1)} · {movieItem.mediaType}
              </p>
              <p>上映/播出：{movieItem.releaseMonth}</p>
              <p>主创 / 类型：{movieItem.directorOrStudio}（{movieItem.genres.join(" / ")}）</p>
              <p className="pt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {movieItem.summary}
              </p>
            </div>
          </section>
        )}

        {weiboItem && articleData?.eventDigest && (
          <section className="mt-6 border-l-2 border-[#c8102e] bg-slate-50 px-4 py-3.5 dark:bg-slate-900/70">
            <h2 className="text-xs font-bold tracking-wider text-[#c8102e] uppercase dark:text-red-400">
              热搜事件脉络梳理
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {articleData.eventDigest}
            </p>
          </section>
        )}

        {musicItem && (
          <section className="mt-6 border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-[#111622] sm:p-5">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="h-32 w-32 shrink-0 overflow-hidden border border-slate-200 bg-slate-900 dark:border-slate-700">
                {musicItem.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={musicItem.coverUrl}
                    alt={musicItem.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Music2 className="h-10 w-10 text-slate-400" />
                  </div>
                )}
              </div>

              <div className="flex-1">
                <p className="text-xs font-semibold text-[#c8102e] dark:text-red-400">
                  {musicItem.releaseType} · {musicItem.genre} · {musicItem.releaseDate}
                </p>
                <p className="mt-1 text-base font-bold text-slate-950 dark:text-white">
                  {musicItem.artist}
                  {musicItem.albumName ? ` · 《${musicItem.albumName}》` : ""}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {musicItem.summary}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleMusicPlay("netease")}
                    disabled={musicLoading}
                    className="inline-flex items-center gap-1.5 bg-[#c8102e] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#a00d25]"
                  >
                    {musicPlaying ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    {musicLoading
                      ? "加载中..."
                      : musicPlaying
                        ? "暂停播放"
                        : "站内听完整版"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMusicPlay("youtube")}
                    disabled={musicLoading}
                    className="inline-flex items-center gap-1.5 border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#c8102e] hover:text-[#c8102e] dark:border-slate-700 dark:text-slate-300"
                  >
                    <Youtube className="h-3.5 w-3.5" />
                    切换 YouTube 完整版
                  </button>
                  <span className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    {musicLabel}
                  </span>
                </div>
              </div>
            </div>

            {musicMode === "netease_embed" && neteaseEmbedId && (
              <div className="mt-4">
                <iframe
                  title={musicItem.title}
                  className="h-[86px] w-full border-0"
                  allow="autoplay"
                  src={`https://music.163.com/outchain/player?type=2&id=${neteaseEmbedId}&auto=1&height=66`}
                />
              </div>
            )}

            {musicMode === "youtube" && youtubeId && (
              <div className="mt-4 overflow-hidden border border-slate-200 bg-black dark:border-slate-800">
                <YoutubeEmbedPlayer
                  videoId={youtubeId}
                  title={musicItem.title}
                  autoplay
                />
              </div>
            )}
          </section>
        )}

        {artItem && (
          <section className="mt-6 space-y-6">
            <div className="overflow-hidden border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={artItem.imageUrl}
                alt={artItem.title}
                className="mx-auto max-h-[520px] w-full object-contain"
              />
              <p className="mt-2.5 text-center text-xs text-slate-500">
                {artItem.originalTitle} · {artItem.artist}（{artItem.year}）· {artItem.medium} · 馆藏：{artItem.museum}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="border-l-2 border-[#c8102e] bg-slate-50 p-4 dark:bg-slate-900/70">
                <h2 className="text-xs font-bold tracking-wider text-[#c8102e] uppercase">
                  名画故事
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {artItem.story}
                </p>
              </div>
              <div className="border-l-2 border-slate-900 bg-slate-50 p-4 dark:border-slate-300 dark:bg-slate-900/70">
                <h2 className="text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-slate-200">
                  审美解析（共 {artItem.totalChars} 字）
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {artItem.analysis}
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Loading indicator while fetching full body / thread / related news */}
        {articleLoading && (
          <div className="mt-8 flex items-center gap-2 border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/50">
            <Loader2 className="h-4 w-4 animate-spin text-[#c8102e]" />
            正在站内解析正文与完整上下文内容...
          </div>
        )}

        {/* Extracted Images (Articles & Social Posts, proxied for hotlink/HTTP resilience) */}
        {articleData?.images && articleData.images.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {articleData.images
              .slice(0, 4)
              .filter((imgUrl) => !brokenImages[imgUrl])
              .map((imgUrl, idx) => {
                const proxied = `/api/image?url=${encodeURIComponent(imgUrl)}${
                  resolvedUrl ? `&ref=${encodeURIComponent(resolvedUrl)}` : ""
                }`;
                return (
                  <div
                    key={imgUrl}
                    className="overflow-hidden border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={proxied}
                      alt={`${resolvedTitle} 配图 ${idx + 1}`}
                      className="max-h-80 w-full object-contain"
                      loading="lazy"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [imgUrl]: true }))
                      }
                    />
                  </div>
                );
              })}
          </div>
        )}

        {/* Full Article Body / Post Paragraphs */}
        {!artItem && bodyParagraphs.length > 0 && (
          <article className="mt-6 space-y-4 text-[15px] leading-[1.85] text-slate-800 dark:text-slate-200">
            {articleData?.mode === "full_article" && (
              <div className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                正文全文（站内排版阅读）
              </div>
            )}
            {bodyParagraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </article>
        )}

        {/* External Embedded Article Card inside Global Social Post */}
        {articleData?.externalCard && (
          <div className="mt-5 border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-[#111622]">
            <p className="text-[11px] font-semibold text-slate-400">帖子引用的报道卡片</p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
              {articleData.externalCard.title}
            </p>
            {articleData.externalCard.description && (
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {articleData.externalCard.description}
              </p>
            )}
          </div>
        )}

        {/* Lyrics for Music Detail */}
        {musicItem && articleData?.lyrics && articleData.lyrics.length > 0 && (
          <section className="mt-8 border-t border-slate-200 pt-5 dark:border-slate-800">
            <h2 className="text-xs font-bold tracking-wider text-slate-900 uppercase dark:text-slate-200">
              完整歌词
            </h2>
            <div className="mt-3 max-h-96 space-y-1.5 overflow-y-auto border border-slate-200 bg-slate-50/50 p-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#111622] dark:text-slate-300">
              {articleData.lyrics.map((line, idx) => (
                <p key={idx}>{line}</p>
              ))}
            </div>
          </section>
        )}

        {/* Hot Comments Section (Global Hot & Hacker News) */}
        {detailComments.length > 0 && (
          <section className="mt-8 border-t-2 border-slate-900 pt-4 dark:border-slate-200">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              热门评论（共 {detailComments.length} 条）
            </h2>
            <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
              {detailComments.map((comment, idx) => (
                <li key={comment.id} className="py-3 text-sm leading-relaxed">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      #{idx + 1} @{comment.author}
                    </span>
                    {typeof comment.score === "number" && (
                      <span className="font-mono">{comment.score.toLocaleString()} 赞</span>
                    )}
                  </div>
                  <p className="mt-1.5 text-slate-700 dark:text-slate-300">
                    {showOriginal && comment.originalText
                      ? comment.originalText
                      : comment.text}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Related News Coverage (clickable IN-SITE without leaving website!) */}
        {articleData?.relatedStories && articleData.relatedStories.length > 0 && (
          <section className="mt-8 border-t-2 border-slate-900 pt-4 dark:border-slate-200">
            <h2 className="text-base font-bold text-slate-950 dark:text-white">
              {activeCategory === "weibo" ? "热搜追踪 · 站内相关新闻报道" : "相关报道 · 站内延伸阅读"}
            </h2>
            <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-800">
              {articleData.relatedStories.map((story, idx) => (
                <li key={idx} className="py-3.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="font-semibold text-[#c8102e] dark:text-red-400">
                      {story.source}
                    </span>
                    <span>站内阅读</span>
                  </div>
                  <Link
                    href={buildArticleDetailHref("tech", `rel-${idx}-${idParam}`, {
                      title: story.title,
                      url: story.url,
                      source: story.source,
                    })}
                    className="mt-1 block text-[15px] font-bold text-slate-900 transition-colors hover:text-[#c8102e] dark:text-slate-100 dark:hover:text-red-400"
                  >
                    {story.title}
                  </Link>
                  {story.summary && (
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {story.summary}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* More from Same Section */}
        {siblings.length > 0 && (
          <section className="mt-10 border-t border-slate-200 pt-5 dark:border-slate-800">
            <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
              同板块更多内容
            </h2>
            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800/80">
              {siblings.map((sib) => (
                <li key={sib.id} className="py-2.5">
                  <Link
                    href={sib.href}
                    className="group flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="truncate font-medium text-slate-800 transition-colors group-hover:text-[#c8102e] dark:text-slate-200 dark:group-hover:text-red-400">
                      {sib.title}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-slate-400">
                      {sib.meta}
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Quiet Footer Attribution (no third-party auto-redirect) */}
        <footer className="mt-12 border-t border-slate-200 pt-4 text-center text-xs text-slate-400 dark:border-slate-800">
          内容已聚合至本站站内详情页 · 信息归属：{resolvedSource}
        </footer>
      </main>

      {toastMsg && (
        <div className="fixed bottom-8 left-1/2 z-50 -translate-x-1/2 bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg dark:bg-white dark:text-slate-950">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
