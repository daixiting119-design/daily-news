import { DailyFeedPayload } from "../types";
import {
  fetchEconomyPolicyNews,
  fetchFunnyNews,
  fetchMoviesDoubanTop5,
  fetchMusicNewReleases,
  fetchTechAiNews,
  fetchWeiboEntertainmentTop5,
} from "./fetchers";

interface CachedEntry {
  payload: DailyFeedPayload;
  expiresAt: number;
}

const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes in-memory cache per warm serverless instance
let memoryCache: CachedEntry | null = null;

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

  return {
    iso: now.toISOString(),
    date: `${year}-${month}-${day}`,
    displayDate: `${year}年${Number(month)}月${Number(day)}日`,
    weekday,
    monthLabel: `${year}年${Number(month)}月`,
    monthSlug: `${year}-${month}`,
    edition: `第 ${dayOfYear} 期`,
  };
}

export async function getDailyFeed(forceRefresh = false): Promise<DailyFeedPayload> {
  if (!forceRefresh && memoryCache && Date.now() < memoryCache.expiresAt) {
    return memoryCache.payload;
  }

  const ctx = getChinaDateContext();

  const [tech, entertainment, economy, music, movies, funny] =
    await Promise.all([
      fetchTechAiNews(ctx.iso),
      fetchWeiboEntertainmentTop5(ctx.iso),
      fetchEconomyPolicyNews(ctx.iso),
      fetchMusicNewReleases(ctx.date),
      fetchMoviesDoubanTop5(ctx.monthSlug),
      fetchFunnyNews(ctx.iso),
    ]);

  const liveCategoriesCount = [
    tech.sourceStatus,
    entertainment.sourceStatus,
    economy.sourceStatus,
    music.sourceStatus,
    movies.sourceStatus,
    funny.sourceStatus,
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
      entertainment,
      economy,
      music,
      movies,
      funny,
    },
  };

  memoryCache = {
    payload,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };

  return payload;
}

export function buildDailyDigestMarkdown(feed: DailyFeedPayload): string {
  const lines: string[] = [
    `# 📰 每日新闻推送 · ${feed.displayDate} ${feed.weekday}（${feed.edition}）`,
    "",
    "## 🤖 科技资讯 · AI 前沿动态",
    ...feed.categories.tech.items
      .slice(0, 5)
      .map((item, i) => `${i + 1}. ${item.title} [${item.tags.join("/")}]`),
    "",
    "## 🔥 国内娱乐八卦 · 微博热搜前五",
    ...feed.categories.entertainment.items
      .slice(0, 5)
      .map(
        (item) =>
          `${item.rank}. ${item.hotTag ? `[${item.hotTag}] ` : ""}${item.title}（热度 ${item.heat}）`
      ),
    "",
    "## 🏛️ 经济新闻 · 国内重要文件",
    ...feed.categories.economy.items
      .slice(0, 5)
      .map((item, i) => `${i + 1}. 【${item.authority}·${item.docType}】${item.title}`),
    "",
    "## 🎵 音乐资讯 · 每日新专辑 / 新单曲",
    ...feed.categories.music.items
      .slice(0, 5)
      .map(
        (item, i) =>
          `${i + 1}. [${item.releaseType}] ${item.artist} - ${item.title}（${item.releaseDate}）`
      ),
    "",
    `## 🎬 影视资讯 · ${feed.monthLabel} 豆瓣评分前五`,
    ...feed.categories.movies.allTop5
      .slice(0, 5)
      .map(
        (item) =>
          `${item.rank}. 【${item.mediaType}】《${item.title}》 — 豆瓣 ${item.doubanScore.toFixed(1)} 分`
      ),
    "",
    "## 😂 搞笑新闻 · 今日乐子",
    ...feed.categories.funny.items
      .slice(0, 4)
      .map((item, i) => `${i + 1}. ${item.title}`),
  ];

  return lines.join("\n");
}
