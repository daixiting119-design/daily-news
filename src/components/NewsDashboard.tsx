"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  Disc3,
  ExternalLink,
  Film,
  Flame,
  Landmark,
  Laugh,
  LayoutGrid,
  Moon,
  Newspaper,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Sun,
  Trash2,
} from "lucide-react";
import { CATEGORY_LIST } from "@/lib/categories";
import { DailyFeedPayload, NewsCategoryId } from "@/lib/types";
import { DailyDigestModal } from "./DailyDigestModal";
import { EconomyPolicySection } from "./sections/EconomyPolicySection";
import { FunnyNewsSection } from "./sections/FunnyNewsSection";
import { MoviesDoubanSection } from "./sections/MoviesDoubanSection";
import { MusicReleasesSection } from "./sections/MusicReleasesSection";
import { TechAiSection } from "./sections/TechAiSection";
import { WeiboHotSection } from "./sections/WeiboHotSection";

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
const LAUGHS_KEY = "daily-news-pulse:laughs";
const THEME_KEY = "daily-news-pulse:theme";

const CATEGORY_ICONS: Record<NewsCategoryId, React.ReactNode> = {
  tech: <Sparkles className="h-3.5 w-3.5" />,
  entertainment: <Flame className="h-3.5 w-3.5" />,
  economy: <Landmark className="h-3.5 w-3.5" />,
  music: <Disc3 className="h-3.5 w-3.5" />,
  movies: <Film className="h-3.5 w-3.5" />,
  funny: <Laugh className="h-3.5 w-3.5" />,
};

export function NewsDashboard({
  initialFeed,
}: {
  initialFeed: DailyFeedPayload;
}) {
  const [feed, setFeed] = useState<DailyFeedPayload>(initialFeed);
  const [activeTab, setActiveTab] = useState<ActiveTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [digestOpen, setDigestOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [savedItems, setSavedItems] = useState<SavedBookmark[]>([]);
  const [laughsMap, setLaughsMap] = useState<Record<string, boolean>>({});
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Hydrate persisted client preferences
  useEffect(() => {
    try {
      const storedTheme = localStorage.getItem(THEME_KEY);
      if (storedTheme === "dark") {
        setDarkMode(true);
        document.documentElement.classList.add("dark");
      }
      const storedBm = localStorage.getItem(BOOKMARKS_KEY);
      if (storedBm) setSavedItems(JSON.parse(storedBm));
      const storedLaughs = localStorage.getItem(LAUGHS_KEY);
      if (storedLaughs) setLaughsMap(JSON.parse(storedLaughs));
    } catch {
      // ignore storage errors
    }
  }, []);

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
      showToast(exists ? "已从收藏夹移除" : "已加入今日收藏夹");
      return next;
    });
  };

  const toggleLaugh = (id: string) => {
    setLaughsMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(LAUGHS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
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
      showToast("已重新拉取六大分类最新新闻！");
    } catch {
      showToast("刷新失败，请检查网络连接后重试");
    } finally {
      setRefreshing(false);
    }
  };

  // Keyword filter across all 6 categories
  const q = searchQuery.trim().toLowerCase();

  const filteredTech = useMemo(() => {
    if (!q) return feed.categories.tech.items;
    return feed.categories.tech.items.filter((i) =>
      `${i.title} ${i.summary} ${i.source} ${i.tags.join(" ")}`
        .toLowerCase()
        .includes(q)
    );
  }, [feed.categories.tech.items, q]);

  const filteredEnt = useMemo(() => {
    if (!q) return feed.categories.entertainment.items;
    return feed.categories.entertainment.items.filter((i) =>
      `${i.title} ${i.summary} ${i.source}`.toLowerCase().includes(q)
    );
  }, [feed.categories.entertainment.items, q]);

  const filteredEco = useMemo(() => {
    if (!q) return feed.categories.economy.items;
    return feed.categories.economy.items.filter((i) =>
      `${i.title} ${i.summary} ${i.authority} ${i.docType} ${i.keyPoints.join(" ")}`
        .toLowerCase()
        .includes(q)
    );
  }, [feed.categories.economy.items, q]);

  const filteredMusic = useMemo(() => {
    if (!q) return feed.categories.music.items;
    return feed.categories.music.items.filter((i) =>
      `${i.title} ${i.artist} ${i.releaseType} ${i.genre} ${i.summary}`
        .toLowerCase()
        .includes(q)
    );
  }, [feed.categories.music.items, q]);

  const filteredMovies = useMemo(() => {
    if (!q) return feed.categories.movies;
    const match = (title: string, summary: string, director: string, genres: string[]) =>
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

  const filteredFunny = useMemo(() => {
    if (!q) return feed.categories.funny.items;
    return feed.categories.funny.items.filter((i) =>
      `${i.title} ${i.summary} ${i.punchline} ${i.tag}`
        .toLowerCase()
        .includes(q)
    );
  }, [feed.categories.funny.items, q]);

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

  return (
    <div className="min-h-screen pb-16">
      {/* Masthead */}
      <header className="border-b border-stone-200/90 bg-white/90 backdrop-blur-md dark:border-stone-800 dark:bg-[#121418]/90">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          {/* Top metadata bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/70 pb-3 text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-semibold text-stone-800 dark:text-stone-200">
                {feed.displayDate} · {feed.weekday}
              </span>
              <span className="text-stone-300 dark:text-stone-700">|</span>
              <span>{feed.edition}</span>
              <span className="text-stone-300 dark:text-stone-700">|</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="live-dot h-2 w-2 rounded-full bg-emerald-500" />
                最近同步 {updatedTimeStr}（{feed.liveCategoriesCount}/6 板块实时源）
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleDarkMode}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs text-stone-600 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800"
                title="切换明暗主题"
              >
                {darkMode ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    日间
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    夜间
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Main Brand & Action Row */}
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-stone-900 text-amber-300 shadow-sm dark:bg-amber-500 dark:text-stone-950">
                <Newspaper className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-baseline gap-2.5">
                  <h1 className="font-serif text-2xl font-black tracking-tight text-stone-950 dark:text-stone-50 sm:text-3xl">
                    每日速递
                  </h1>
                  <span className="text-[11px] font-bold tracking-[0.22em] text-stone-400 uppercase">
                    DAILY PULSE
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400 sm:text-sm">
                  AI前沿 · 微博热搜前五 · 国内经济文件 · 每日新歌新专 · 当月豆瓣前五 · 搞笑新闻
                </p>
              </div>
            </div>

            {/* Search & Primary Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:w-56 sm:flex-none">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索今日新闻关键词..."
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-9 pr-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-stone-400 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:focus:border-stone-500"
                />
              </div>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-60 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200 dark:hover:bg-stone-800"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
                {refreshing ? "拉取中" : "立即刷新"}
              </button>

              <button
                type="button"
                onClick={() => setDigestOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
              >
                <Send className="h-3.5 w-3.5" />
                今日推送简报
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Sticky Category Navigation */}
      <nav className="sticky top-0 z-30 border-b border-stone-200/80 bg-paper-50/95 backdrop-blur-md dark:border-stone-800 dark:bg-[#0e1013]/95">
        <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-3 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActiveTab("all")}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              activeTab === "all"
                ? "bg-stone-900 text-white shadow-sm dark:bg-stone-100 dark:text-stone-950"
                : "bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100 dark:bg-stone-900 dark:text-stone-300 dark:ring-stone-800 dark:hover:bg-stone-800"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            全部精选
          </button>

          {CATEGORY_LIST.map((cat) => {
            const active = activeTab === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveTab(cat.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-stone-900 text-white shadow-sm dark:bg-stone-100 dark:text-stone-950"
                    : "bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100 dark:bg-stone-900 dark:text-stone-300 dark:ring-stone-800 dark:hover:bg-stone-800"
                }`}
              >
                {CATEGORY_ICONS[cat.id]}
                {cat.shortName}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setActiveTab("bookmarks")}
            className={`ml-auto inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              activeTab === "bookmarks"
                ? "bg-amber-600 text-white shadow-sm"
                : "bg-white text-stone-600 ring-1 ring-stone-200 hover:bg-stone-100 dark:bg-stone-900 dark:text-stone-300 dark:ring-stone-800 dark:hover:bg-stone-800"
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            收藏夹
            {savedItems.length > 0 && (
              <span className="rounded-full bg-amber-100 px-1.5 py-0.2 text-[10px] font-bold text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                {savedItems.length}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        {/* Quick Category Rule Strip on "All" view */}
        {activeTab === "all" && !q && (
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORY_LIST.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveTab(cat.id)}
                className={`group rounded-xl border p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-sm ${cat.bgTint} ${cat.borderTint}`}
              >
                <div className={`flex items-center gap-1.5 text-xs font-bold ${cat.accent}`}>
                  {CATEGORY_ICONS[cat.id]}
                  {cat.name}
                </div>
                <p className="mt-1 text-[11px] font-medium text-stone-600 dark:text-stone-400">
                  {cat.ruleBadge}
                </p>
              </button>
            ))}
          </div>
        )}

        {/* All Overview Grid */}
        {activeTab === "all" && (
          <div className="space-y-6">
            {/* Row 1: Tech AI (wide) + Weibo Hot Top 5 */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <TechAiSection
                  items={filteredTech}
                  sourceStatus={feed.categories.tech.sourceStatus}
                  fetchedFrom={feed.categories.tech.fetchedFrom}
                  compact
                  bookmarks={bookmarkIds}
                  onToggleBookmark={toggleBookmark}
                  onViewAll={() => setActiveTab("tech")}
                />
              </div>
              <div className="lg:col-span-5">
                <WeiboHotSection
                  items={filteredEnt}
                  sourceStatus={feed.categories.entertainment.sourceStatus}
                  fetchedFrom={feed.categories.entertainment.fetchedFrom}
                  compact
                  bookmarks={bookmarkIds}
                  onToggleBookmark={toggleBookmark}
                  onViewAll={() => setActiveTab("entertainment")}
                />
              </div>
            </div>

            {/* Row 2: Economy Domestic Important Documents */}
            <EconomyPolicySection
              items={filteredEco}
              sourceStatus={feed.categories.economy.sourceStatus}
              fetchedFrom={feed.categories.economy.fetchedFrom}
              compact
              bookmarks={bookmarkIds}
              onToggleBookmark={toggleBookmark}
              onViewAll={() => setActiveTab("economy")}
            />

            {/* Row 3: Movies / TV / Anime Douban Top 5 */}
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

            {/* Row 4: Music Strict New Releases */}
            <MusicReleasesSection
              items={filteredMusic}
              sourceStatus={feed.categories.music.sourceStatus}
              fetchedFrom={feed.categories.music.fetchedFrom}
              compact
              bookmarks={bookmarkIds}
              onToggleBookmark={toggleBookmark}
              onViewAll={() => setActiveTab("music")}
            />

            {/* Row 5: Funny News */}
            <FunnyNewsSection
              items={filteredFunny}
              sourceStatus={feed.categories.funny.sourceStatus}
              fetchedFrom={feed.categories.funny.fetchedFrom}
              compact
              laughsMap={laughsMap}
              onToggleLaugh={toggleLaugh}
              bookmarks={bookmarkIds}
              onToggleBookmark={toggleBookmark}
              onViewAll={() => setActiveTab("funny")}
            />
          </div>
        )}

        {/* Dedicated Category Views */}
        {activeTab === "tech" && (
          <TechAiSection
            items={filteredTech}
            sourceStatus={feed.categories.tech.sourceStatus}
            fetchedFrom={feed.categories.tech.fetchedFrom}
            bookmarks={bookmarkIds}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {activeTab === "entertainment" && (
          <WeiboHotSection
            items={filteredEnt}
            sourceStatus={feed.categories.entertainment.sourceStatus}
            fetchedFrom={feed.categories.entertainment.fetchedFrom}
            bookmarks={bookmarkIds}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {activeTab === "economy" && (
          <EconomyPolicySection
            items={filteredEco}
            sourceStatus={feed.categories.economy.sourceStatus}
            fetchedFrom={feed.categories.economy.fetchedFrom}
            bookmarks={bookmarkIds}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {activeTab === "music" && (
          <MusicReleasesSection
            items={filteredMusic}
            sourceStatus={feed.categories.music.sourceStatus}
            fetchedFrom={feed.categories.music.fetchedFrom}
            bookmarks={bookmarkIds}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {activeTab === "movies" && (
          <MoviesDoubanSection
            allTop5={filteredMovies.allTop5}
            byType={filteredMovies.byType}
            monthLabel={feed.monthLabel}
            sourceStatus={filteredMovies.sourceStatus}
            fetchedFrom={filteredMovies.fetchedFrom}
            bookmarks={bookmarkIds}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {activeTab === "funny" && (
          <FunnyNewsSection
            items={filteredFunny}
            sourceStatus={feed.categories.funny.sourceStatus}
            fetchedFrom={feed.categories.funny.fetchedFrom}
            laughsMap={laughsMap}
            onToggleLaugh={toggleLaugh}
            bookmarks={bookmarkIds}
            onToggleBookmark={toggleBookmark}
          />
        )}

        {/* Bookmarks View */}
        {activeTab === "bookmarks" && (
          <section className="rounded-2xl border border-stone-200/90 bg-white p-6 shadow-sm dark:border-stone-800 dark:bg-[#15181d]">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4 dark:border-stone-800">
              <div>
                <h2 className="font-serif text-xl font-bold text-stone-900 dark:text-stone-50">
                  我的新闻收藏夹
                </h2>
                <p className="mt-1 text-xs text-stone-500">
                  已本地保存在当前浏览器，随时回顾你标记的重要资讯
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
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-3 py-1.5 text-xs text-stone-500 hover:bg-stone-100 hover:text-rose-600 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  清空
                </button>
              )}
            </div>

            {savedItems.length === 0 ? (
              <div className="py-12 text-center">
                <Bookmark className="mx-auto h-8 w-8 text-stone-300 dark:text-stone-700" />
                <p className="mt-3 text-sm text-stone-500">
                  还没有收藏任何新闻，点击任意卡片上的「收藏」按钮即可保存。
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-stone-100 dark:divide-stone-800">
                {savedItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] text-stone-400">
                        <span className="rounded bg-stone-100 px-2 py-0.5 font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                          {item.category}
                        </span>
                        <span>{item.source}</span>
                      </div>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 block truncate font-medium text-stone-900 hover:text-amber-700 dark:text-stone-100 dark:hover:text-amber-400"
                      >
                        {item.title}
                      </a>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => toggleBookmark(item)}
                        className="rounded-md p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                        title="移出收藏"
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
      <footer className="mx-auto mt-12 max-w-7xl border-t border-stone-200/80 px-4 pt-6 text-center text-xs text-stone-400 dark:border-stone-800 sm:px-6 lg:px-8">
        <p>
          每日速递 · Daily Pulse — 基于 Next.js 构建，支持 Cloudflare Workers 与 Vercel 部署
        </p>
        <p className="mt-1">
          六大垂直规则：科技 AI 前沿 · 微博娱乐热搜前五 · 国内重要经济文件 · 每日新专辑/新歌曲 · 当月影视剧动漫豆瓣前五 · 搞笑新闻
        </p>
      </footer>

      {/* Daily Digest Modal */}
      <DailyDigestModal
        feed={feed}
        open={digestOpen}
        onClose={() => setDigestOpen(false)}
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-stone-900 px-4 py-2 text-xs font-medium text-white shadow-lg dark:bg-stone-100 dark:text-stone-950">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
