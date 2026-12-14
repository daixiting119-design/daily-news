import { DailyFeedPayload } from "../types";
import {
  fetchEconomyPolicyNews,
  fetchGlobalHotTop3,
  fetchMoviesDoubanTop5,
  fetchMusicNewReleases,
  fetchTechAiNews,
  fetchWeiboHotTop10,
} from "./fetchers";
import { getDailyPainting } from "./paintings";

interface CachedEntry {
  payload: DailyFeedPayload;
  expiresAt: number;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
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

export async function getDailyFeed(forceRefresh = false): Promise<DailyFeedPayload> {
  if (!forceRefresh && memoryCache && Date.now() < memoryCache.expiresAt) {
    return memoryCache.payload;
  }

  const ctx = getChinaDateContext();

  const [tech, weibo, global, economy, music, movies] = await Promise.all([
    fetchTechAiNews(ctx.iso),
    fetchWeiboHotTop10(ctx.iso),
    fetchGlobalHotTop3(),
    fetchEconomyPolicyNews(ctx.iso),
    fetchMusicNewReleases(ctx.date, ctx.year),
    fetchMoviesDoubanTop5(ctx.year, ctx.monthSlug),
  ]);

  const painting = getDailyPainting(ctx.dayOfYear);

  const liveCategoriesCount = [
    tech.sourceStatus,
    weibo.sourceStatus,
    global.sourceStatus,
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
