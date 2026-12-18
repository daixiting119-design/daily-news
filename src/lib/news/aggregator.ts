import { DailyFeedPayload } from "../types";
import {
  getFallbackEconomyPolicies,
  getFallbackGlobalHotTop3,
  getFallbackGlobalVideos,
  getFallbackMoviesByType,
  getFallbackMusicReleases,
  getFallbackTechNews,
  getFallbackWeiboTop10,
} from "./fallback";
import {
  fetchEconomyPolicyNews,
  fetchGlobalHotTop3,
  fetchMoviesDoubanTop5,
  fetchMusicNewReleases,
  fetchTechAiNews,
  fetchWeiboHotTop10,
} from "./fetchers";
import { getDailyPainting } from "./paintings";
import { fetchGlobalTrendingVideos } from "./videosFetcher";

interface CachedEntry {
  payload: DailyFeedPayload;
  expiresAt: number;
}

export type LazySectionId =
  | "tech"
  | "weibo"
  | "global"
  | "videos"
  | "economy"
  | "music"
  | "movies";

const CACHE_TTL_MS = 2 * 60 * 1000;
let memoryCache: CachedEntry | null = null;
const sectionCache = new Map<
  LazySectionId,
  { data: unknown; date: string; expiresAt: number }
>();

function getChinaDateContext() {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "long",
  });
  const parts = formatter.formatToParts(now);
  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  const weekday = parts.find((p) => p.type === "weekday")?.value ?? "星期一";

  const startOfYear = new Date(`${year}-01-01T00:00:00+08:00`);
  const dayOfYear = Math.max(
    1,
    Math.floor((now.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)) + 1
  );

  // Launch baseline: 2026-12-14 is Issue 1 ("第 1 期")
  const launchStart = new Date("2026-12-14T00:00:00+08:00");
  const todayStart = new Date(`${year}-${month}-${day}T00:00:00+08:00`);
  const issueNumber = Math.max(
    1,
    Math.floor((todayStart.getTime() - launchStart.getTime()) / (1000 * 60 * 60 * 24)) + 1
  );

  return {
    iso: now.toISOString(),
    year,
    date: `${year}-${month}-${day}`,
    displayDate: `${year}年${Number(month)}月${Number(day)}日`,
    weekday,
    monthLabel: `${year}年${Number(month)}月`,
    monthSlug: `${year}-${month}`,
    dayOfYear,
    edition: `第 ${issueNumber} 期`,
  };
}

export function getInstantOrCachedFeed(): {
  feed: DailyFeedPayload;
  needsLiveSync: boolean;
} {
  if (memoryCache && Date.now() < memoryCache.expiresAt) {
    return { feed: memoryCache.payload, needsLiveSync: false };
  }

  const ctx = getChinaDateContext();
  const painting = getDailyPainting(ctx.dayOfYear);
  const moviesByType = getFallbackMoviesByType(ctx.monthSlug);
  const allTop5 = [
    ...moviesByType["电影"],
    ...moviesByType["电视剧"],
    ...moviesByType["动漫"],
  ]
    .sort((a, b) => b.doubanScore - a.doubanScore)
    .slice(0, 5)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  const feed: DailyFeedPayload = {
    date: ctx.date,
    displayDate: ctx.displayDate,
    weekday: ctx.weekday,
    edition: ctx.edition,
    updatedAt: ctx.iso,
    monthLabel: ctx.monthLabel,
    liveCategoriesCount: 1,
    categories: {
      tech: {
        items: getFallbackTechNews(ctx.iso),
        sourceStatus: "fallback",
        fetchedFrom: "AI 前沿极速缓存",
      },
      weibo: {
        items: getFallbackWeiboTop10(ctx.iso),
        sourceStatus: "fallback",
        fetchedFrom: "微博热搜极速缓存",
      },
      global: {
        items: getFallbackGlobalHotTop3(),
        sourceStatus: "fallback",
        fetchedFrom: "全球热帖极速缓存（后台同步中）",
      },
      videos: {
        items: getFallbackGlobalVideos(),
        sourceStatus: "fallback",
        fetchedFrom: "YouTube + Google 热搜极速缓存",
      },
      economy: {
        items: getFallbackEconomyPolicies(ctx.iso),
        sourceStatus: "fallback",
        fetchedFrom: "国内经济极速缓存",
      },
      music: {
        items: getFallbackMusicReleases(ctx.date),
        sourceStatus: "fallback",
        fetchedFrom: "音乐新声极速缓存",
      },
      movies: {
        allTop5,
        byType: moviesByType,
        sourceStatus: "fallback",
        fetchedFrom: "当月影视极速缓存",
      },
      aesthetics: {
        painting,
        sourceStatus: "live",
        fetchedFrom: "大都会艺术博物馆开放馆藏 · 每日一画",
      },
    },
  };

  return { feed, needsLiveSync: true };
}

export async function getCategorySection<K extends LazySectionId>(
  section: K,
  forceRefresh = false
): Promise<{
  section: K;
  updatedAt: string;
  data: DailyFeedPayload["categories"][K];
}> {
  const ctx = getChinaDateContext();
  const cached = sectionCache.get(section);
  if (!forceRefresh && cached && cached.date === ctx.date && Date.now() < cached.expiresAt) {
    return {
      section,
      updatedAt: ctx.iso,
      data: cached.data as DailyFeedPayload["categories"][K],
    };
  }

  const fetchers: Record<LazySectionId, () => Promise<unknown>> = {
    tech: () => fetchTechAiNews(ctx.iso),
    weibo: () => fetchWeiboHotTop10(ctx.iso),
    global: () => fetchGlobalHotTop3(),
    videos: () => fetchGlobalTrendingVideos(),
    economy: () => fetchEconomyPolicyNews(ctx.iso),
    music: () => fetchMusicNewReleases(ctx.date, ctx.year),
    movies: () => fetchMoviesDoubanTop5(ctx.year, ctx.monthSlug, ctx.date),
  };

  const data = (await fetchers[section]()) as DailyFeedPayload["categories"][K];
  sectionCache.set(section, {
    data,
    date: ctx.date,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });

  return { section, updatedAt: ctx.iso, data };
}

export async function getDailyFeed(forceRefresh = false): Promise<DailyFeedPayload> {
  const ctx = getChinaDateContext();
  if (
    !forceRefresh &&
    memoryCache &&
    memoryCache.payload.date === ctx.date &&
    Date.now() < memoryCache.expiresAt
  ) {
    return memoryCache.payload;
  }

  const [techRes, weiboRes, globalRes, videosRes, economyRes, musicRes, moviesRes] =
    await Promise.all([
      getCategorySection("tech", forceRefresh),
      getCategorySection("weibo", forceRefresh),
      getCategorySection("global", forceRefresh),
      getCategorySection("videos", forceRefresh),
      getCategorySection("economy", forceRefresh),
      getCategorySection("music", forceRefresh),
      getCategorySection("movies", forceRefresh),
    ]);

  const tech = techRes.data;
  const weibo = weiboRes.data;
  const global = globalRes.data;
  const videos = videosRes.data;
  const economy = economyRes.data;
  const music = musicRes.data;
  const movies = moviesRes.data;

  const painting = getDailyPainting(ctx.dayOfYear);

  const liveCategoriesCount = [
    tech.sourceStatus,
    weibo.sourceStatus,
    global.sourceStatus,
    videos.sourceStatus,
    economy.sourceStatus,
    music.sourceStatus,
    movies.sourceStatus,
    "live" as const,
  ].filter((s) => s === "live").length;

  const payload: DailyFeedPayload = {
    date: ctx.date,
    displayDate: ctx.displayDate,
    weekday: ctx.weekday,
    edition: ctx.edition,
    updatedAt: ctx.iso,
    monthLabel: ctx.monthLabel,
    liveCategoriesCount,
    categories: {
      tech,
      weibo,
      global,
      videos,
      economy,
      music,
      movies,
      aesthetics: {
        painting,
        sourceStatus: "live",
        fetchedFrom: "大都会艺术博物馆开放馆藏 · 每日一画",
      },
    },
  };

  memoryCache = {
    payload,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };

  return payload;
}

export function buildDailyDigestMarkdown(feed: DailyFeedPayload): string {
  const p = feed.categories.aesthetics.painting;
  const lines: string[] = [
    `# 每日新闻推送 · ${feed.displayDate} ${feed.weekday}（${feed.edition}）`,
    "",
    "## 科技前沿 · AI 动态与简评",
    ...feed.categories.tech.items
      .slice(0, 5)
      .map(
        (item, i) =>
          `${i + 1}. ${item.title}\n   简评：${item.commentary}`
      ),
    "",
    "## 微博热搜 · 综合排名前十",
    ...feed.categories.weibo.items
      .slice(0, 10)
      .map(
        (item) =>
          `${item.rank}. ${item.hotTag ? `[${item.hotTag}] ` : ""}${item.title}（${item.category} · 热度 ${item.heat}）`
      ),
    "",
    "## 全球热帖 · 前三帖子与前三热评（中文）",
    ...feed.categories.global.items.slice(0, 3).flatMap((post) => [
      `${post.rank}. ${post.title}（${post.points} 赞 · ${post.commentCount} 评论）`,
      ...post.topComments.slice(0, 3).map((c) => `   - @${c.author}：${c.text}`),
    ]),
    "",
    "## 全球热门视频 · YouTube + Google 热搜",
    ...feed.categories.videos.items.slice(0, 6).map(
      (v) =>
        `${v.rank}. ${v.title}（热词：${v.trendKeyword} · ${v.viewCount}）\n   ${v.highlightSummary}`
    ),
    "",
    "## 国内经济 · 重要文件",
    ...feed.categories.economy.items
      .slice(0, 5)
      .map((item, i) => `${i + 1}. 【${item.authority}·${item.docType}】${item.title}`),
    "",
    "## 音乐新声 · 每日新专辑 / 新单曲",
    ...feed.categories.music.items
      .slice(0, 5)
      .map(
        (item, i) =>
          `${i + 1}. [${item.releaseType}] ${item.artist} - ${item.title}（${item.releaseDate}）`
      ),
    "",
    `## 当月影视 · ${feed.monthLabel} 新上映豆瓣前五`,
    ...feed.categories.movies.allTop5
      .slice(0, 5)
      .map(
        (item) =>
          `${item.rank}. 【${item.mediaType}】《${item.title}》 — 豆瓣 ${item.doubanScore.toFixed(1)} 分`
      ),
    "",
    `## 审美积累 · 今日名画：${p.title}（${p.artist}，${p.year}）`,
    `**故事**：${p.story}`,
    `**解析**：${p.analysis}`,
  ];

  return lines.join("\n");
}
