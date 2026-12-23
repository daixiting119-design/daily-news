"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Bookmark,
  ChevronRight,
  Loader2,
  Moon,
  Music2,
  Pause,
  Play,
  RefreshCw,
  Search,
  Send,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { CATEGORY_LIST } from "@/lib/categories";
import {
  buildArticleDetailHref,
  FEED_CACHE_KEY,
  VIEW_STATE_KEY,
} from "@/lib/detail";
import {
  DailyFeedPayload,
  GlobalVideoItem,
  MusicReleaseItem,
  NewsCategoryId,
} from "@/lib/types";
import { YoutubeEmbedPlayer } from "./YoutubeEmbedPlayer";
import { GlobalHotSection } from "./sections/GlobalHotSection";
import { TechAiSection } from "./sections/TechAiSection";
import { WeiboHotSection } from "./sections/WeiboHotSection";

// Code-split below-the-fold sections & modal for faster initial mobile bundle load
const DailyDigestModal = dynamic(
  () => import("./DailyDigestModal").then((m) => m.DailyDigestModal),
  { ssr: false }
);
const GlobalVideosSection = dynamic(
  () => import("./sections/GlobalVideosSection").then((m) => m.GlobalVideosSection),
  { ssr: true }
);
const EconomyPolicySection = dynamic(
  () => import("./sections/EconomyPolicySection").then((m) => m.EconomyPolicySection),
  { ssr: true }
);
const MusicReleasesSection = dynamic(
  () => import("./sections/MusicReleasesSection").then((m) => m.MusicReleasesSection),
  { ssr: true }
);
const MoviesDoubanSection = dynamic(
  () => import("./sections/MoviesDoubanSection").then((m) => m.MoviesDoubanSection),
  { ssr: true }
);
const AestheticsSection = dynamic(
  () => import("./sections/AestheticsSection").then((m) => m.AestheticsSection),
  { ssr: true }
);

type LazySectionId = "tech" | "weibo" | "global" | "videos" | "economy" | "music" | "movies";
type ActiveTab = "all" | NewsCategoryId | "bookmarks";

interface SavedBookmark {
  id: string;
  title: string;
  category: string;
  url: string;
  source: string;
  savedAt: string;
}

const BOOKMARKS_KEY = "daily-news-pulse:bookmarks";
const THEME_KEY = "daily-news-pulse:theme";
const LOADED_SECTIONS_KEY = "daily-news-pulse:loaded-sections";
const ALL_LAZY_SECTIONS: LazySectionId[] = [
  "tech",
  "weibo",
  "global",
  "videos",
  "economy",
  "music",
  "movies",
];

function createEmptyLoadedMap(defaultVal: boolean): Record<LazySectionId, boolean> {
  return {
    tech: defaultVal,
    weibo: defaultVal,
    global: defaultVal,
    videos: defaultVal,
    economy: defaultVal,
    music: defaultVal,
    movies: defaultVal,
  };
}

function SectionSkeleton({
  title,
  rows = 4,
  gridCols = 1,
}: {
  title: string;
  rows?: number;
  gridCols?: 1 | 2 | 3;
}) {
  return (
    <section aria-busy="true">
      <div className="flex items-center justify-between border-t-2 border-slate-900 pt-3 pb-2 dark:border-slate-200">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-slate-950 dark:text-white">{title}</h2>
          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <Loader2 className="h-3 w-3 animate-spin text-[#c8102e]" />
            加载中...
          </span>
        </div>
      </div>
      <div
        className={`mt-3 grid gap-4 ${
          gridCols === 3
            ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            : gridCols === 2
              ? "grid-cols-1 md:grid-cols-2"
              : "grid-cols-1"
        }`}
      >
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60"
          />
        ))}
      </div>
    </section>
  );
}

function LazySectionSlot({
  sectionId,
  title,
  isLoaded,
  rows,
  gridCols,
  onVisible,
  children,
}: {
  sectionId: LazySectionId;
  title: string;
  isLoaded: boolean;
  rows?: number;
  gridCols?: 1 | 2 | 3;
  onVisible: (id: LazySectionId) => void;
  children: React.ReactNode;
}) {
  const holderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isLoaded) return;
    const el = holderRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      onVisible(sectionId);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          onVisible(sectionId);
          obs.disconnect();
        }
      },
      { rootMargin: "360px 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [isLoaded, onVisible, sectionId]);

  if (isLoaded) return <>{children}</>;

  return (
    <div ref={holderRef}>
      <SectionSkeleton title={title} rows={rows} gridCols={gridCols} />
    </div>
  );
}

export function NewsDashboard({
  initialFeed,
  initialNeedsSync = false,
}: {
  initialFeed: DailyFeedPayload;
  initialNeedsSync?: boolean;
}) {
  const [feed, setFeed] = useState<DailyFeedPayload>(initialFeed);
  const [loadedSections, setLoadedSections] = useState<Record<LazySectionId, boolean>>(
    () => createEmptyLoadedMap(!initialNeedsSync)
  );
  const [syncingLive, setSyncingLive] = useState(initialNeedsSync);
  const [activeTab, setActiveTab] = useState<ActiveTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [digestOpen, setDigestOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [savedItems, setSavedItems] = useState<SavedBookmark[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Persistent inline Audio + YouTube Full-Song Player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrack, setCurrentTrack] = useState<MusicReleaseItem | null>(null);
  const [loadingMusicId, setLoadingMusicId] = useState<string | null>(null);
  const [playerMode, setPlayerMode] = useState<"audio" | "netease_embed" | "youtube">("audio");
  const [neteaseEmbedId, setNeteaseEmbedId] = useState<string | null>(null);
  const [youtubeVideoId, setYoutubeVideoId] = useState<string | null>(null);
  const [playerSourceLabel, setPlayerSourceLabel] = useState<string>("网易云音乐 · 完整版");
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(240);

  const hydratedRef = useRef(false);
  const restoredFromDetailRef = useRef(false);
  const loadedRef = useRef<Record<LazySectionId, boolean>>(createEmptyLoadedMap(!initialNeedsSync));
  const inFlightRef = useRef<Set<LazySectionId>>(new Set());

  const loadSection = useCallback(
    async (section: LazySectionId, forceRefresh = false) => {
      if (!forceRefresh && (loadedRef.current[section] || inFlightRef.current.has(section))) {
        return;
      }
      inFlightRef.current.add(section);
      setSyncingLive(true);
      try {
        const qs = `section=${section}${forceRefresh ? "&refresh=1" : ""}`;
        const res = await fetch(`/api/news?${qs}`, { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as {
          section: LazySectionId;
          updatedAt: string;
          data: DailyFeedPayload["categories"][LazySectionId];
        };
        if (json?.data) {
          setFeed((prev) => {
            const nextCategories = {
              ...prev.categories,
              [section]: json.data,
            };
            const liveCount = [
              nextCategories.tech.sourceStatus,
              nextCategories.weibo.sourceStatus,
              nextCategories.global.sourceStatus,
              nextCategories.videos.sourceStatus,
              nextCategories.economy.sourceStatus,
              nextCategories.music.sourceStatus,
              nextCategories.movies.sourceStatus,
              nextCategories.aesthetics.sourceStatus,
            ].filter((s) => s === "live").length;
            return {
              ...prev,
              updatedAt: json.updatedAt || prev.updatedAt,
              liveCategoriesCount: liveCount,
              categories: nextCategories,
            };
          });
        }
      } catch {
        // reveal fallback quietly on error
      } finally {
        inFlightRef.current.delete(section);
        loadedRef.current[section] = true;
        setLoadedSections((prev) => ({ ...prev, [section]: true }));
        if (inFlightRef.current.size === 0) {
          setSyncingLive(false);
        }
      }
    },
    []
  );

  const ensureAllSectionsLoaded = useCallback(() => {
    for (const sec of ALL_LAZY_SECTIONS) {
      if (!loadedRef.current[sec]) {
        void loadSection(sec);
      }
    }
  }, [loadSection]);

  useEffect(() => {
    try {
      const storedTheme = localStorage.getItem(THEME_KEY);
      if (storedTheme === "dark") {
        setDarkMode(true);
        document.documentElement.classList.add("dark");
      }
      const storedBm = localStorage.getItem(BOOKMARKS_KEY);
      if (storedBm) setSavedItems(JSON.parse(storedBm));

      // Restore tab, search query, feed snapshot, and scroll ONLY when returning from /article
      const viewRaw = sessionStorage.getItem(VIEW_STATE_KEY);
      if (viewRaw) {
        const saved = JSON.parse(viewRaw) as {
          activeTab?: ActiveTab;
          searchQuery?: string;
          scrollY?: number;
          restorePending?: boolean;
        };
        if (saved?.restorePending) {
          sessionStorage.setItem(
            VIEW_STATE_KEY,
            JSON.stringify({ ...saved, restorePending: false })
          );
          const cachedRaw = sessionStorage.getItem(FEED_CACHE_KEY);
          const loadedRaw = sessionStorage.getItem(LOADED_SECTIONS_KEY);
          if (cachedRaw) {
            const cached = JSON.parse(cachedRaw) as DailyFeedPayload;
            if (
              cached?.categories &&
              cached.categories.videos &&
              cached.date === initialFeed.date
            ) {
              restoredFromDetailRef.current = true;
              setFeed(cached);
              const parsedLoaded = loadedRaw
                ? (JSON.parse(loadedRaw) as Record<LazySectionId, boolean>)
                : createEmptyLoadedMap(true);
              loadedRef.current = parsedLoaded;
              setLoadedSections(parsedLoaded);
              setSyncingLive(false);
            }
          }
          if (saved.activeTab) setActiveTab(saved.activeTab);
          if (typeof saved.searchQuery === "string") {
            setSearchQuery(saved.searchQuery);
          }
          const targetY = typeof saved.scrollY === "number" ? saved.scrollY : 0;
          if (targetY > 0) {
            const restoreScroll = () =>
              window.scrollTo({
                top: targetY,
                behavior: "instant" as ScrollBehavior,
              });
            requestAnimationFrame(() => requestAnimationFrame(restoreScroll));
            setTimeout(restoreScroll, 90);
            setTimeout(restoreScroll, 260);
          }
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      hydratedRef.current = true;
    }

    // Priority Tier 1: immediately load above-the-fold sections (Weibo + Tech)
    // Priority Tier 2: gently prefetch remaining sections after 350ms so tab switches feel instant
    let prefetchTimer: ReturnType<typeof setTimeout> | undefined;
    if (initialNeedsSync && !restoredFromDetailRef.current) {
      void loadSection("weibo");
      void loadSection("tech");
      prefetchTimer = setTimeout(() => {
        void loadSection("global");
        void loadSection("videos");
        void loadSection("economy");
        void loadSection("music");
        void loadSection("movies");
      }, 350);
    }
    return () => {
      if (prefetchTimer) clearTimeout(prefetchTimer);
    };
  }, [initialFeed.date, initialNeedsSync, loadSection]);

  // Trigger section fetch when switching tabs, searching, or opening digest modal
  useEffect(() => {
    if (
      activeTab !== "all" &&
      activeTab !== "aesthetics" &&
      activeTab !== "bookmarks"
    ) {
      void loadSection(activeTab as LazySectionId);
    }
  }, [activeTab, loadSection]);

  useEffect(() => {
    if (searchQuery.trim() || digestOpen) {
      ensureAllSectionsLoaded();
    }
  }, [searchQuery, digestOpen, ensureAllSectionsLoaded]);

  // Keep latest feed snapshot & loaded state in sessionStorage
  useEffect(() => {
    if (!hydratedRef.current && initialNeedsSync) return;
    try {
      sessionStorage.setItem(FEED_CACHE_KEY, JSON.stringify(feed));
      sessionStorage.setItem(
        LOADED_SECTIONS_KEY,
        JSON.stringify(loadedSections)
      );
    } catch {
      // ignore quota/private mode errors
    }
  }, [feed, loadedSections, initialNeedsSync]);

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

  // Client-side Chinese translation hydration for Global Hot posts/comments (in case Worker IP hit translate rate limit)
  const [translatedGlobal, setTranslatedGlobal] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    const hasCn = (s: string) => (s.match(/[\u4e00-\u9fff]/g) ?? []).length >= 3;
    const needed: Array<{ key: string; text: string }> = [];

    for (const post of feed.categories.global.items) {
      if (!hasCn(post.title) && !translatedGlobal[post.id]) {
        needed.push({ key: post.id, text: post.title });
      }
      const cleanSummaryBody = post.plainSummary.replace(/^来自\s+\S+：?/, "");
      if (cleanSummaryBody && !hasCn(cleanSummaryBody) && !translatedGlobal[`${post.id}:sum`]) {
        needed.push({ key: `${post.id}:sum`, text: cleanSummaryBody });
      }
      for (const c of post.topComments) {
        if (!hasCn(c.text) && !translatedGlobal[c.id]) {
          needed.push({ key: c.id, text: c.text });
        }
      }
    }
    for (const v of feed.categories.videos?.items ?? []) {
      if (v.title && !hasCn(v.title) && !translatedGlobal[v.id]) {
        needed.push({ key: v.id, text: v.title });
      }
      const cleanVideoSum = (v.highlightSummary || "").replace(/^看点摘要[:：]?\s*/, "");
      if (cleanVideoSum && !hasCn(cleanVideoSum) && !translatedGlobal[`${v.id}:sum`]) {
        needed.push({ key: `${v.id}:sum`, text: cleanVideoSum });
      }
    }
    if (needed.length === 0) return;

    let cancelled = false;

    const translateViaGoogle = async (text: string): Promise<string | null> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      try {
        const res = await fetch(
          `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=${encodeURIComponent(text.slice(0, 1500))}`,
          { signal: controller.signal }
        );
        if (!res.ok) return null;
        const data = await res.json();
        if (Array.isArray(data?.[0])) {
          const out = data[0]
            .map((seg: unknown) => (Array.isArray(seg) ? String(seg[0] ?? "") : ""))
            .join("")
            .trim();
          if (out && hasCn(out)) return out;
        }
      } catch {
        // ignore
      } finally {
        clearTimeout(timer);
      }
      return null;
    };

    const translateViaMyMemory = async (text: string): Promise<string | null> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      try {
        const res = await fetch(
          `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 350))}&langpair=en|zh-CN`,
          { signal: controller.signal }
        );
        if (!res.ok) return null;
        const j = (await res.json()) as {
          responseStatus?: number;
          responseData?: { translatedText?: string };
        };
        const out = j?.responseData?.translatedText?.trim();
        if (out && j.responseStatus === 200 && hasCn(out)) return out;
      } catch {
        // ignore
      } finally {
        clearTimeout(timer);
      }
      return null;
    };

    (async () => {
      const updates: Record<string, string> = {};
      // 1) Try a single batched Google Translate request first (1 request total)
      const sep = "\n|||\n";
      const joined = needed.map((x) => x.text.replace(/\r?\n/g, " ")).join(sep);
      let batchWorked = false;
      if (joined.length <= 1500) {
        const batchOut = await translateViaGoogle(joined);
        if (batchOut) {
          const parts = batchOut.split(/\s*\|\|\|\s*/);
          if (parts.length === needed.length) {
            needed.forEach((item, idx) => {
              if (parts[idx]?.trim()) updates[item.key] = parts[idx].trim();
            });
            batchWorked = true;
          }
        }
      }

      // 2) Fast parallel fallback via MyMemory (works directly in mainland China browsers)
      if (!batchWorked) {
        await Promise.all(
          needed.map(async (item) => {
            const out =
              (await translateViaMyMemory(item.text)) ??
              (await translateViaGoogle(item.text));
            if (out) updates[item.key] = out;
          })
        );
      }

      if (!cancelled && Object.keys(updates).length > 0) {
        setTranslatedGlobal((prev) => ({ ...prev, ...updates }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [feed.categories.global.items, feed.categories.videos?.items, translatedGlobal]);

  const formatMmSs = (sec: number) => {
    const safe = Math.max(0, Math.floor(sec));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handlePlayTrack = async (
    item: MusicReleaseItem,
    prefer: "netease" | "youtube" = "netease"
  ) => {
    const audio = audioRef.current;

    // Toggle play/pause if clicking same track in same mode
    if (
      currentTrack?.id === item.id &&
      ((prefer === "netease" &&
        (playerMode === "audio" || playerMode === "netease_embed")) ||
        (prefer === "youtube" && playerMode === "youtube"))
    ) {
      if (playerMode === "audio" && audio) {
        if (isPlaying) {
          audio.pause();
          setIsPlaying(false);
        } else {
          audio.play().catch(() => showToast("音频播放失败，可点击 YT 切换 YouTube 播放"));
          setIsPlaying(true);
        }
      } else {
        stopAudio();
      }
      return;
    }

    // Synchronous autoplay path for NetEase full MP3 stream (preserves browser user-gesture token!)
    if (prefer === "netease" && item.neteaseId && audio) {
      setYoutubeVideoId(null);
      setNeteaseEmbedId(null);
      setPlayerMode("audio");
      setPlayerSourceLabel("网易云音乐 · 完整版");
      setCurrentTrack(item);
      setAudioProgress(0);
      setAudioDuration(item.durationSec && item.durationSec > 0 ? item.durationSec : 240);
      audio.src = `/api/music/stream?id=${encodeURIComponent(item.neteaseId)}`;
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          // If MP3 stream is VIP-locked or blocked, fall back to NetEase official embed or YouTube
          setIsPlaying(false);
          if (item.neteaseId) {
            setPlayerMode("netease_embed");
            setNeteaseEmbedId(item.neteaseId);
            setPlayerSourceLabel("网易云音乐 · 官方播放器");
          }
        });
      return;
    }

    setLoadingMusicId(item.id);
    try {
      const cleanTitle = item.title.replace(/[《》]/g, "");
      const query = `${item.artist} ${cleanTitle}`.trim();
      const params = new URLSearchParams({
        q: query,
        prefer,
      });
      if (item.neteaseId) params.set("id", item.neteaseId);

      const res = await fetch(`/api/music/play?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        showToast("暂未获取到该曲目完整播放源，可点击右上角去原平台听");
        return;
      }

      const data = (await res.json()) as {
        mode: "audio" | "netease_embed" | "youtube";
        url?: string;
        neteaseId?: string;
        videoId?: string;
        durationSec?: number;
        source?: string;
      };

      if (data.mode === "youtube" && data.videoId) {
        if (audio) {
          audio.pause();
          audio.currentTime = 0;
        }
        setNeteaseEmbedId(null);
        setPlayerMode("youtube");
        setYoutubeVideoId(data.videoId);
        setPlayerSourceLabel(data.source || "YouTube · 完整版");
        setCurrentTrack(item);
        setIsPlaying(true);
      } else if (data.mode === "netease_embed" && data.neteaseId) {
        if (audio) {
          audio.pause();
          audio.currentTime = 0;
        }
        setYoutubeVideoId(null);
        setNeteaseEmbedId(data.neteaseId);
        setPlayerMode("netease_embed");
        setPlayerSourceLabel(data.source || "网易云音乐 · 官方播放器");
        setCurrentTrack(item);
        setIsPlaying(true);
      } else {
        showToast("未找到可播放的完整音源");
      }
    } catch {
      showToast("获取完整播放源失败，请稍后重试");
    } finally {
      setLoadingMusicId(null);
    }
  };

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsPlaying(false);
    setYoutubeVideoId(null);
    setNeteaseEmbedId(null);
    setCurrentTrack(null);
    setAudioProgress(0);
  };

  const bookmarkIds = useMemo(
    () => new Set(savedItems.map((b) => b.id)),
    [savedItems]
  );

  const toggleBookmark = (entry: {
    id: string;
    title: string;
    category: string;
    url: string;
    source: string;
  }) => {
    setSavedItems((prev) => {
      const exists = prev.some((x) => x.id === entry.id);
      const next = exists
        ? prev.filter((x) => x.id !== entry.id)
        : [{ ...entry, savedAt: new Date().toISOString() }, ...prev];
      try {
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      showToast(exists ? "已从收藏夹移除" : "已加入收藏夹");
      return next;
    });
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const res = await fetch("/api/news?refresh=1", { cache: "no-store" });
      if (!res.ok) throw new Error("refresh failed");
      const data = (await res.json()) as DailyFeedPayload;
      setFeed(data);
      const allLoaded = createEmptyLoadedMap(true);
      loadedRef.current = allLoaded;
      setLoadedSections(allLoaded);
      showToast("已刷新全部板块最新内容");
    } catch {
      showToast("刷新失败，请稍后重试");
    } finally {
      setRefreshing(false);
    }
  };

  // Search filtering
  const q = searchQuery.trim().toLowerCase();

  const filteredTech = useMemo(() => {
    if (!q) return feed.categories.tech.items;
    return feed.categories.tech.items.filter((i) =>
      `${i.title} ${i.summary} ${i.commentary} ${i.source} ${i.tags.join(" ")}`
        .toLowerCase()
        .includes(q)
    );
  }, [feed.categories.tech.items, q]);

  const filteredGlobal = useMemo(() => {
    const hydrated = feed.categories.global.items.map((post) => ({
      ...post,
      title: translatedGlobal[post.id] ?? post.title,
      plainSummary: translatedGlobal[`${post.id}:sum`]
        ? `来自 ${post.subreddit || post.platform}：${translatedGlobal[`${post.id}:sum`]}`
        : post.plainSummary,
      topComments: post.topComments.map((c) => ({
        ...c,
        text: translatedGlobal[c.id] ?? c.text,
      })),
    }));
    if (!q) return hydrated;
    return hydrated.filter((i) =>
      `${i.title} ${i.originalTitle} ${i.plainSummary} ${i.topComments.map((c) => c.text).join(" ")}`
        .toLowerCase()
        .includes(q)
    );
  }, [feed.categories.global.items, translatedGlobal, q]);

  const filteredVideos = useMemo(() => {
    const raw = feed.categories.videos?.items ?? [];
    const list = raw.map((v) => ({
      ...v,
      title: translatedGlobal[v.id] ?? v.title,
      highlightSummary: translatedGlobal[`${v.id}:sum`] ?? v.highlightSummary,
    }));
    if (!q) return list;
    return list.filter((v) =>
      `${v.title} ${v.originalTitle} ${v.trendKeyword} ${v.highlightSummary} ${v.channel}`
        .toLowerCase()
        .includes(q)
    );
  }, [feed.categories.videos, translatedGlobal, q]);

  const handlePlayVideo = (video: GlobalVideoItem) => {
    audioRef.current?.pause();
    setIsPlaying(false);
    setNeteaseEmbedId(null);
    setPlayerMode("youtube");
    setYoutubeVideoId(video.videoId);
    setPlayerSourceLabel(`${video.source} · ${video.viewCount}`);
    setCurrentTrack({
      id: video.id,
      title: video.title,
      artist: video.channel,
      releaseType: "新单曲",
      summary: video.highlightSummary,
      genre: "全球热门视频",
      releaseDate: video.publishedTime,
      source: video.source,
      url: video.url,
      isLive: video.isLive,
      youtubeVideoId: video.videoId,
    });
  };

  const filteredWeibo = useMemo(() => {
    if (!q) return feed.categories.weibo.items;
    return feed.categories.weibo.items.filter((i) =>
      `${i.title} ${i.summary} ${i.category}`.toLowerCase().includes(q)
    );
  }, [feed.categories.weibo.items, q]);

  const filteredEco = useMemo(() => {
    if (!q) return feed.categories.economy.items;
    return feed.categories.economy.items.filter((i) =>
      `${i.title} ${i.summary} ${i.authority} ${i.docType}`
        .toLowerCase()
        .includes(q)
    );
  }, [feed.categories.economy.items, q]);

  const filteredMusic = useMemo(() => {
    if (!q) return feed.categories.music.items;
    return feed.categories.music.items.filter((i) =>
      `${i.title} ${i.artist} ${i.albumName ?? ""} ${i.releaseType} ${i.genre}`
        .toLowerCase()
        .includes(q)
    );
  }, [feed.categories.music.items, q]);

  const filteredMovies = useMemo(() => {
    if (!q) return feed.categories.movies;
    const match = (
      title: string,
      summary: string,
      director: string,
      genres: string[]
    ) =>
      `${title} ${summary} ${director} ${genres.join(" ")}`
        .toLowerCase()
        .includes(q);
    return {
      ...feed.categories.movies,
      allTop5: feed.categories.movies.allTop5.filter((m) =>
        match(m.title, m.summary, m.directorOrStudio, m.genres)
      ),
      byType: {
        电影: feed.categories.movies.byType["电影"].filter((m) =>
          match(m.title, m.summary, m.directorOrStudio, m.genres)
        ),
        电视剧: feed.categories.movies.byType["电视剧"].filter((m) =>
          match(m.title, m.summary, m.directorOrStudio, m.genres)
        ),
        动漫: feed.categories.movies.byType["动漫"].filter((m) =>
          match(m.title, m.summary, m.directorOrStudio, m.genres)
        ),
      },
    };
  }, [feed.categories.movies, q]);

  const updatedTimeStr = useMemo(() => {
    try {
      return new Intl.DateTimeFormat("zh-CN", {
        timeZone: "Asia/Shanghai",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(feed.updatedAt));
    } catch {
      return "--:--";
    }
  }, [feed.updatedAt]);

  const saveScrollStateForDetail = (e: React.MouseEvent<HTMLDivElement>) => {
    const link = (e.target as HTMLElement | null)?.closest('a[href^="/article"]');
    if (!link) return;
    try {
      sessionStorage.setItem(FEED_CACHE_KEY, JSON.stringify(feed));
      sessionStorage.setItem(
        VIEW_STATE_KEY,
        JSON.stringify({
          activeTab,
          searchQuery,
          scrollY: window.scrollY,
          restorePending: true,
        })
      );
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen pb-24" onClickCapture={saveScrollStateForDetail}>
      {/* Hidden shared HTML5 Audio Element */}
      <audio
        ref={audioRef}
        preload="auto"
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setAudioProgress(el.currentTime);
          if (Number.isFinite(el.duration) && el.duration > 0) {
            setAudioDuration(el.duration);
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
          setAudioProgress(0);
        }}
        onError={() => {
          setIsPlaying(false);
          if (currentTrack && playerMode === "audio") {
            showToast("该曲目直连受限，正在尝试为您切换播放源...");
            handlePlayTrack(currentTrack, "youtube");
          }
        }}
      />

      {/* CGTN-style Minimalist Top Utility Bar */}
      <div className="border-b border-slate-200 bg-slate-50 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-[#080b11] dark:text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {feed.displayDate} {feed.weekday}
            </span>
            <span>·</span>
            <span>{feed.edition}</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <span
                className={`live-dot h-1.5 w-1.5 rounded-full ${
                  syncingLive ? "bg-amber-500" : "bg-emerald-600"
                }`}
              />
              {syncingLive
                ? "正在后台同步最新实时新闻..."
                : `同步时间 ${updatedTimeStr}（${feed.liveCategoriesCount}/8 板块实时）`}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleDarkMode}
            className="inline-flex items-center gap-1 text-slate-600 transition-colors hover:text-[#c8102e] dark:text-slate-300"
          >
            {darkMode ? (
              <>
                <Sun className="h-3 w-3 text-amber-400" />
                日间模式
              </>
            ) : (
              <>
                <Moon className="h-3 w-3" />
                深色模式
              </>
            )}
          </button>
        </div>
      </div>

      {/* CGTN-style Clean Masthead & Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0b0f17]/95">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Brand + Search + Controls */}
          <div className="flex flex-col gap-3 py-3.5 md:flex-row md:items-center md:justify-between">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className="flex items-center gap-3 text-left"
            >
              <span className="flex h-8 w-8 items-center justify-center bg-[#c8102e] text-xs font-black tracking-tighter text-white">
                DP
              </span>
              <div className="flex items-baseline gap-2.5">
                <span className="text-xl font-black tracking-tight text-slate-950 dark:text-white sm:text-2xl">
                  每日速递
                </span>
                <span className="text-[11px] font-bold tracking-[0.2em] text-slate-400 uppercase">
                  DAILY PULSE
                </span>
              </div>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-56 sm:flex-none">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="检索今日关键词..."
                  className="w-full border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-slate-400"
                />
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1 border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
                {refreshing ? "同步中" : "刷新"}
              </button>

              <button
                type="button"
                onClick={() => setDigestOpen(true)}
                className="inline-flex items-center gap-1.5 bg-[#c8102e] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#a00d25]"
              >
                <Send className="h-3.5 w-3.5" />
                推送简报
              </button>
            </div>
          </div>

          {/* Single-line CGTN Underline Navigation */}
          <nav className="no-scrollbar flex items-center gap-6 overflow-x-auto border-t border-slate-100 dark:border-slate-800/80">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`shrink-0 border-b-2 py-2.5 text-xs font-bold transition-colors ${
                activeTab === "all"
                  ? "border-[#c8102e] text-[#c8102e] dark:text-red-400"
                  : "border-transparent text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              全部要闻
            </button>

            {CATEGORY_LIST.map((cat) => {
              const active = activeTab === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveTab(cat.id)}
                  className={`shrink-0 border-b-2 py-2.5 text-xs font-bold transition-colors ${
                    active
                      ? "border-[#c8102e] text-[#c8102e] dark:text-red-400"
                      : "border-transparent text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {cat.shortName}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveTab("bookmarks")}
              className={`ml-auto inline-flex shrink-0 items-center gap-1 border-b-2 py-2.5 text-xs font-bold transition-colors ${
                activeTab === "bookmarks"
                  ? "border-[#c8102e] text-[#c8102e] dark:text-red-400"
                  : "border-transparent text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              收藏
              {savedItems.length > 0 && (
                <span className="rounded-full bg-slate-200 px-1.5 text-[10px] text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                  {savedItems.length}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* Main Editorial Content (Progressive Section Lazy Loading) */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {activeTab === "all" && (
          <div className="space-y-10">
            {/* Row 1 (Above the fold): Tech AI (7 cols) + Weibo Hot Top 10 (5 cols) */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                {loadedSections.tech ? (
                  <TechAiSection
                    items={filteredTech}
                    sourceStatus={feed.categories.tech.sourceStatus}
                    fetchedFrom={feed.categories.tech.fetchedFrom}
                    compact
                    bookmarks={bookmarkIds}
                    onToggleBookmark={toggleBookmark}
                    onViewAll={() => setActiveTab("tech")}
                  />
                ) : (
                  <SectionSkeleton title="科技前沿" rows={4} />
                )}
              </div>
              <div className="lg:col-span-5">
                {loadedSections.weibo ? (
                  <WeiboHotSection
                    items={filteredWeibo}
                    sourceStatus={feed.categories.weibo.sourceStatus}
                    fetchedFrom={feed.categories.weibo.fetchedFrom}
                    compact
                    bookmarks={bookmarkIds}
                    onToggleBookmark={toggleBookmark}
                    onViewAll={() => setActiveTab("weibo")}
                  />
                ) : (
                  <SectionSkeleton title="微博热搜" rows={5} />
                )}
              </div>
            </div>

            {/* Row 2 (Lazy-loaded via IntersectionObserver): Global Hot Top 3 */}
            <LazySectionSlot
              sectionId="global"
              title="全球热帖"
              isLoaded={loadedSections.global}
              rows={3}
              onVisible={loadSection}
            >
              <GlobalHotSection
                items={filteredGlobal}
                sourceStatus={feed.categories.global.sourceStatus}
                fetchedFrom={feed.categories.global.fetchedFrom}
                compact
                bookmarks={bookmarkIds}
                onToggleBookmark={toggleBookmark}
                onViewAll={() => setActiveTab("global")}
              />
            </LazySectionSlot>

            {/* Row 2b (Lazy-loaded): Global Trending Videos (YouTube + Google Trends) */}
            <LazySectionSlot
              sectionId="videos"
              title="全球热门视频"
              isLoaded={loadedSections.videos}
              rows={3}
              gridCols={3}
              onVisible={loadSection}
            >
              <GlobalVideosSection
                items={filteredVideos}
                sourceStatus={feed.categories.videos?.sourceStatus ?? "fallback"}
                fetchedFrom={
                  feed.categories.videos?.fetchedFrom ?? "YouTube + Google 热搜"
                }
                compact
                playingVideoId={playerMode === "youtube" ? youtubeVideoId : null}
                onPlayVideo={handlePlayVideo}
                bookmarks={bookmarkIds}
                onToggleBookmark={toggleBookmark}
                onViewAll={() => setActiveTab("videos")}
              />
            </LazySectionSlot>

            {/* Row 3 (Lazy-loaded): Domestic Economy Policy Documents */}
            <LazySectionSlot
              sectionId="economy"
              title="国内经济"
              isLoaded={loadedSections.economy}
              rows={4}
              gridCols={2}
              onVisible={loadSection}
            >
              <EconomyPolicySection
                items={filteredEco}
                sourceStatus={feed.categories.economy.sourceStatus}
                fetchedFrom={feed.categories.economy.fetchedFrom}
                compact
                bookmarks={bookmarkIds}
                onToggleBookmark={toggleBookmark}
                onViewAll={() => setActiveTab("economy")}
              />
            </LazySectionSlot>

            {/* Row 4 (Lazy-loaded): Playable Music New Releases */}
            <LazySectionSlot
              sectionId="music"
              title="音乐新声"
              isLoaded={loadedSections.music}
              rows={3}
              gridCols={3}
              onVisible={loadSection}
            >
              <MusicReleasesSection
                items={filteredMusic}
                sourceStatus={feed.categories.music.sourceStatus}
                fetchedFrom={feed.categories.music.fetchedFrom}
                compact
                playingId={currentTrack?.id ?? null}
                loadingId={loadingMusicId}
                isPlaying={isPlaying}
                onPlayTrack={handlePlayTrack}
                bookmarks={bookmarkIds}
                onToggleBookmark={toggleBookmark}
                onViewAll={() => setActiveTab("music")}
              />
            </LazySectionSlot>

            {/* Row 5 (Lazy-loaded): Current-Month Movies / TV / Anime Douban Top 5 */}
            <LazySectionSlot
              sectionId="movies"
              title="当月影视"
              isLoaded={loadedSections.movies}
              rows={4}
              onVisible={loadSection}
            >
              <MoviesDoubanSection
                allTop5={filteredMovies.allTop5}
                byType={filteredMovies.byType}
                monthLabel={feed.monthLabel}
                sourceStatus={filteredMovies.sourceStatus}
                fetchedFrom={filteredMovies.fetchedFrom}
                compact
                bookmarks={bookmarkIds}
                onToggleBookmark={toggleBookmark}
                onViewAll={() => setActiveTab("movies")}
              />
            </LazySectionSlot>

            {/* Row 6: Aesthetics Daily Masterpiece */}
            <AestheticsSection
              painting={feed.categories.aesthetics.painting}
              sourceStatus={feed.categories.aesthetics.sourceStatus}
              fetchedFrom={feed.categories.aesthetics.fetchedFrom}
              bookmarks={bookmarkIds}
              onToggleBookmark={toggleBookmark}
              onViewAll={() => setActiveTab("aesthetics")}
            />
          </div>
        )}

        {activeTab === "tech" &&
          (loadedSections.tech ? (
            <TechAiSection
              items={filteredTech}
              sourceStatus={feed.categories.tech.sourceStatus}
              fetchedFrom={feed.categories.tech.fetchedFrom}
              bookmarks={bookmarkIds}
              onToggleBookmark={toggleBookmark}
            />
          ) : (
            <SectionSkeleton title="科技前沿" rows={5} />
          ))}

        {activeTab === "weibo" &&
          (loadedSections.weibo ? (
            <WeiboHotSection
              items={filteredWeibo}
              sourceStatus={feed.categories.weibo.sourceStatus}
              fetchedFrom={feed.categories.weibo.fetchedFrom}
              bookmarks={bookmarkIds}
              onToggleBookmark={toggleBookmark}
            />
          ) : (
            <SectionSkeleton title="微博热搜" rows={6} />
          ))}

        {activeTab === "global" &&
          (loadedSections.global ? (
            <GlobalHotSection
              items={filteredGlobal}
              sourceStatus={feed.categories.global.sourceStatus}
              fetchedFrom={feed.categories.global.fetchedFrom}
              bookmarks={bookmarkIds}
              onToggleBookmark={toggleBookmark}
            />
          ) : (
            <SectionSkeleton title="全球热帖" rows={3} />
          ))}

        {activeTab === "videos" &&
          (loadedSections.videos ? (
            <GlobalVideosSection
              items={filteredVideos}
              sourceStatus={feed.categories.videos?.sourceStatus ?? "fallback"}
              fetchedFrom={
                feed.categories.videos?.fetchedFrom ?? "YouTube + Google 热搜"
              }
              playingVideoId={playerMode === "youtube" ? youtubeVideoId : null}
              onPlayVideo={handlePlayVideo}
              bookmarks={bookmarkIds}
              onToggleBookmark={toggleBookmark}
            />
          ) : (
            <SectionSkeleton title="全球热门视频" rows={6} gridCols={3} />
          ))}

        {activeTab === "economy" &&
          (loadedSections.economy ? (
            <EconomyPolicySection
              items={filteredEco}
              sourceStatus={feed.categories.economy.sourceStatus}
              fetchedFrom={feed.categories.economy.fetchedFrom}
              bookmarks={bookmarkIds}
              onToggleBookmark={toggleBookmark}
            />
          ) : (
            <SectionSkeleton title="国内经济" rows={4} gridCols={2} />
          ))}

        {activeTab === "music" &&
          (loadedSections.music ? (
            <MusicReleasesSection
              items={filteredMusic}
              sourceStatus={feed.categories.music.sourceStatus}
              fetchedFrom={feed.categories.music.fetchedFrom}
              playingId={currentTrack?.id ?? null}
              loadingId={loadingMusicId}
              isPlaying={isPlaying}
              onPlayTrack={handlePlayTrack}
              bookmarks={bookmarkIds}
              onToggleBookmark={toggleBookmark}
            />
          ) : (
            <SectionSkeleton title="音乐新声" rows={6} gridCols={3} />
          ))}

        {activeTab === "movies" &&
          (loadedSections.movies ? (
            <MoviesDoubanSection
              allTop5={filteredMovies.allTop5}
              byType={filteredMovies.byType}
              monthLabel={feed.monthLabel}
              sourceStatus={filteredMovies.sourceStatus}
              fetchedFrom={filteredMovies.fetchedFrom}
              bookmarks={bookmarkIds}
              onToggleBookmark={toggleBookmark}
            />
          ) : (
            <SectionSkeleton title="当月影视" rows={5} />
          ))}

        {activeTab === "aesthetics" && (
          <AestheticsSection
            painting={feed.categories.aesthetics.painting}
            sourceStatus={feed.categories.aesthetics.sourceStatus}
            fetchedFrom={feed.categories.aesthetics.fetchedFrom}
            bookmarks={bookmarkIds}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {activeTab === "bookmarks" && (
          <section>
            <div className="flex items-center justify-between border-t-2 border-slate-900 pt-3 pb-4 dark:border-slate-200">
              <div>
                <h2 className="text-xl font-bold text-slate-950 dark:text-white">
                  我的新闻收藏
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  保存在本地浏览器的文章、政策、音乐与名画记录
                </p>
              </div>
              {savedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSavedItems([]);
                    localStorage.removeItem(BOOKMARKS_KEY);
                    showToast("已清空收藏夹");
                  }}
                  className="inline-flex items-center gap-1 border border-slate-300 px-3 py-1 text-xs text-slate-600 hover:border-[#c8102e] hover:text-[#c8102e] dark:border-slate-700 dark:text-slate-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  清空
                </button>
              )}
            </div>

            {savedItems.length === 0 ? (
              <p className="py-12 text-center text-xs text-slate-400">
                暂无收藏内容，点击任意条目右侧的书签图标即可加入。
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {savedItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span className="font-semibold text-[#c8102e] dark:text-red-400">
                          {item.category}
                        </span>
                        <span>·</span>
                        <span>{item.source}</span>
                      </div>
                      <Link
                        href={buildArticleDetailHref(
                          item.id.startsWith("wb-") || item.id.startsWith("weibo-")
                            ? "weibo"
                            : item.id.startsWith("gh-")
                              ? "global"
                              : item.id.startsWith("vid-")
                                ? "videos"
                                : item.id.startsWith("eco-") || item.id.startsWith("econ-")
                                  ? "economy"
                                  : item.id.startsWith("music-")
                                    ? "music"
                                    : item.id.startsWith("movie-") || item.id.startsWith("an-") || item.id.startsWith("tv-")
                                      ? "movies"
                                      : item.id.startsWith("art-")
                                        ? "aesthetics"
                                        : "tech",
                          item.id,
                          {
                            title: item.title,
                            url: item.url,
                            source: item.source,
                          }
                        )}
                        className="mt-1 block truncate text-sm font-semibold text-slate-900 hover:text-[#c8102e] dark:text-slate-100"
                      >
                        {item.title}
                      </Link>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={buildArticleDetailHref(
                          item.id.startsWith("wb-") || item.id.startsWith("weibo-")
                            ? "weibo"
                            : item.id.startsWith("gh-")
                              ? "global"
                              : item.id.startsWith("vid-")
                                ? "videos"
                                : item.id.startsWith("eco-") || item.id.startsWith("econ-")
                                  ? "economy"
                                  : item.id.startsWith("music-")
                                    ? "music"
                                    : item.id.startsWith("movie-") || item.id.startsWith("an-") || item.id.startsWith("tv-")
                                      ? "movies"
                                      : item.id.startsWith("art-")
                                        ? "aesthetics"
                                        : "tech",
                          item.id,
                          {
                            title: item.title,
                            url: item.url,
                            source: item.source,
                          }
                        )}
                        className="p-1 text-slate-400 hover:text-[#c8102e]"
                        title="在站内查看详情"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(item)}
                        className="p-1 text-slate-400 hover:text-[#c8102e]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="mx-auto mt-14 max-w-7xl border-t border-slate-200 px-4 pt-6 text-center text-xs text-slate-400 dark:border-slate-800 sm:px-6 lg:px-8">
        <p>每日速递 · DAILY PULSE — 运行于 Cloudflare Workers</p>
        <p className="mt-1">
          科技前沿（中文简评） · 微博热搜前十 · 全球热帖前三 · 全球热门视频（YouTube + Google 热搜） · 国内经济文件 · 音乐新歌完整版 · 当月新上映豆瓣前五 · 审美积累每日名画
        </p>
      </footer>

      {/* Persistent Bottom Full-Song Player Bar (NetEase MP3 or YouTube Embed) */}
      {currentTrack && playerMode === "audio" && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur-md dark:border-slate-800 dark:bg-[#111622]/95">
          <div className="mx-auto flex max-w-7xl items-center gap-4">
            <button
              type="button"
              onClick={() => handlePlayTrack(currentTrack, "netease")}
              className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#c8102e] text-white transition-colors hover:bg-[#a00d25]"
              aria-label={isPlaying ? "暂停" : "播放"}
            >
              {isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="ml-0.5 h-4 w-4" />
              )}
            </button>

            <div className="flex min-w-0 flex-1 items-center gap-3">
              {currentTrack.coverUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentTrack.coverUrl}
                  alt={currentTrack.title}
                  className="hidden h-9 w-9 shrink-0 object-cover sm:block"
                />
              ) : (
                <Music2 className="hidden h-5 w-5 shrink-0 text-slate-400 sm:block" />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <p className="truncate font-bold text-slate-950 dark:text-white">
                    {currentTrack.title}
                    <span className="ml-2 font-normal text-slate-500">
                      {currentTrack.artist}
                    </span>
                    <span className="ml-2 hidden text-[10px] font-medium text-emerald-700 dark:text-emerald-400 sm:inline">
                      [{playerSourceLabel}]
                    </span>
                  </p>
                  <span className="shrink-0 font-mono text-[11px] text-slate-400">
                    {formatMmSs(audioProgress)} / {formatMmSs(audioDuration)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={audioDuration || 240}
                  step={1}
                  value={audioProgress}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    if (audioRef.current) {
                      audioRef.current.currentTime = next;
                    }
                    setAudioProgress(next);
                  }}
                  className="mt-1 h-1 w-full cursor-pointer accent-[#c8102e]"
                  aria-label="播放进度"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => handlePlayTrack(currentTrack, "youtube")}
              className="hidden shrink-0 border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-600 hover:border-[#c8102e] hover:text-[#c8102e] dark:border-slate-700 dark:text-slate-300 sm:inline-block"
            >
              切到 YouTube
            </button>

            <button
              type="button"
              onClick={stopAudio}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              aria-label="关闭播放器"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {currentTrack && playerMode === "netease_embed" && neteaseEmbedId && (
        <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-2 shadow-lg backdrop-blur-md dark:border-slate-800 dark:bg-[#111622]/95">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 overflow-hidden">
              <iframe
                title={`${currentTrack.artist} - ${currentTrack.title}`}
                className="h-[86px] w-full border-0"
                allow="autoplay"
                src={`https://music.163.com/outchain/player?type=2&id=${neteaseEmbedId}&auto=1&height=66`}
              />
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handlePlayTrack(currentTrack, "youtube")}
                className="border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-[#c8102e] hover:text-[#c8102e] dark:border-slate-700 dark:text-slate-300"
              >
                切到 YouTube 完整版
              </button>
              <button
                type="button"
                onClick={stopAudio}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label="关闭播放器"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {currentTrack && playerMode === "youtube" && youtubeVideoId && (
        <div className="fixed bottom-3 right-3 z-40 w-[330px] max-w-[calc(100vw-24px)] overflow-hidden border border-slate-300 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#111622]">
          <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
            <div className="min-w-0">
              <p className="truncate font-bold text-slate-950 dark:text-white">
                {currentTrack.title} · {currentTrack.artist}
              </p>
              <p className="text-[10px] text-[#c8102e]">{playerSourceLabel}</p>
            </div>
            <button
              type="button"
              onClick={stopAudio}
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              aria-label="关闭 YouTube 播放器"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <YoutubeEmbedPlayer
            videoId={youtubeVideoId}
            title={`${currentTrack.artist} - ${currentTrack.title}`}
            autoplay
            compact
          />
        </div>
      )}

      {digestOpen && (
        <DailyDigestModal
          feed={feed}
          open={digestOpen}
          onClose={() => setDigestOpen(false)}
        />
      )}

      {toastMsg && (
        <div className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg dark:bg-white dark:text-slate-950">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
