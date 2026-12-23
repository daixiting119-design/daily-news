import { DailyFeedPayload } from "../types";
import {
  getFallbackEconomyPolicies,
  getFallbackHotBooks,
  getFallbackMoviesByType,
  getFallbackMusicReleases,
  getFallbackSteamGames,
  getFallbackTechNews,
  getFallbackWeiboTop10,
} from "./fallback";
import {
  fetchEconomyPolicyNews,
  fetchMonthlyHotBooks,
  fetchMonthlySteamGames,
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

export type LazySectionId =
  | "tech"
  | "weibo"
  | "economy"
  | "music"
  | "movies"
  | "books"
  | "games";

const FRESH_LIVE_TTL_MS = 10 * 60 * 1000;
const FRESH_FALLBACK_TTL_MS = 60 * 1000;
const STALE_WINDOW_MS = 45 * 60 * 1000;
const CACHE_TTL_MS = FRESH_LIVE_TTL_MS;

interface SectionCacheRecord {
  data: unknown;
  date: string;
  updatedAt: string;
  cachedAt: number;
  freshUntil: number;
  staleUntil: number;
  isLive: boolean;
}

interface CfCacheApi {
  match: (request: Request | string) => Promise<Response | undefined>;
  put: (request: Request | string, response: Response) => Promise<void>;
}

let memoryCache: CachedEntry | null = null;
const sectionCache = new Map<LazySectionId, SectionCacheRecord>();
const inFlightSectionFetches = new Map<string, Promise<SectionCacheRecord>>();

function getCloudflareEdgeCache(): CfCacheApi | null {
  try {
    const c = (globalThis as unknown as { caches?: { default?: CfCacheApi } }).caches?.default;
    return c && typeof c.match === "function" && typeof c.put === "function" ? c : null;
  } catch {
    return null;
  }
}

async function runInBackground(task: Promise<unknown>): Promise<void> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const cf = await getCloudflareContext({ async: true });
    const waitUntil = (cf?.ctx as { waitUntil?: (p: Promise<unknown>) => void } | undefined)?.waitUntil;
    if (typeof waitUntil === "function") {
      waitUntil(task.catch(() => undefined));
      return;
    }
  } catch {
    // non-Worker runtime
  }
  void task.catch(() => undefined);
}

function buildEdgeSectionCacheUrl(section: LazySectionId, date: string): string {
  return `https://cache.daily-news-pulse.internal/v2/section/${section}/${date}`;
}

async function readEdgeSectionCache(
  section: LazySectionId,
  date: string
): Promise<SectionCacheRecord | null> {
  const edgeCache = getCloudflareEdgeCache();
  if (!edgeCache) return null;
  try {
    const res = await edgeCache.match(buildEdgeSectionCacheUrl(section, date));
    if (!res || !res.ok) return null;
    const record = (await res.json()) as SectionCacheRecord;
    if (record && record.date === date && record.data) {
      return record;
    }
    return null;
  } catch {
    return null;
  }
}

async function writeEdgeSectionCache(
  section: LazySectionId,
  record: SectionCacheRecord
): Promise<void> {
  const edgeCache = getCloudflareEdgeCache();
  if (!edgeCache) return;
  try {
    const maxAgeSec = record.isLive
      ? Math.ceil(STALE_WINDOW_MS / 1000)
      : Math.ceil(FRESH_FALLBACK_TTL_MS / 1000);
    const response = new Response(JSON.stringify(record), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": `public, max-age=${maxAgeSec}`,
      },
    });
    await edgeCache.put(buildEdgeSectionCacheUrl(section, record.date), response);
  } catch {
    // ignore edge cache write errors
  }
}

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
      books: {
        items: getFallbackHotBooks(ctx.monthSlug),
        sourceStatus: "fallback",
        fetchedFrom: "每月热门图书极速缓存",
      },
      games: {
        items: getFallbackSteamGames(ctx.monthSlug),
        sourceStatus: "fallback",
        fetchedFrom: "Steam 当月热门游戏极速缓存",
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
  cacheStatus?: "HIT-MEMORY" | "HIT-EDGE" | "STALE-REVALIDATING" | "MISS";
}> {
  const ctx = getChinaDateContext();
  const now = Date.now();

  const fetchAndStore = async (): Promise<SectionCacheRecord> => {
    const flightKey = `${section}:${ctx.date}`;
    const existingFlight = inFlightSectionFetches.get(flightKey);
    if (existingFlight) {
      return existingFlight;
    }

    const work = (async (): Promise<SectionCacheRecord> => {
      const fetchers: Record<LazySectionId, () => Promise<unknown>> = {
        tech: () => fetchTechAiNews(ctx.iso),
        weibo: () => fetchWeiboHotTop10(ctx.iso),
        economy: () => fetchEconomyPolicyNews(ctx.iso),
        music: () => fetchMusicNewReleases(ctx.date, ctx.year),
        movies: () => fetchMoviesDoubanTop5(ctx.year, ctx.monthSlug, ctx.date),
        books: () => fetchMonthlyHotBooks(ctx.monthSlug),
        games: () => fetchMonthlySteamGames(ctx.monthSlug, ctx.date),
      };

      const data = (await fetchers[section]()) as { sourceStatus?: string };
      const isLive = data?.sourceStatus === "live";
      const ts = Date.now();
      const record: SectionCacheRecord = {
        data,
        date: ctx.date,
        updatedAt: new Date(ts).toISOString(),
        cachedAt: ts,
        freshUntil: ts + (isLive ? FRESH_LIVE_TTL_MS : FRESH_FALLBACK_TTL_MS),
        staleUntil: ts + (isLive ? STALE_WINDOW_MS : FRESH_FALLBACK_TTL_MS),
        isLive,
      };

      sectionCache.set(section, record);
      void runInBackground(writeEdgeSectionCache(section, record));
      return record;
    })().finally(() => {
      inFlightSectionFetches.delete(flightKey);
    });

    inFlightSectionFetches.set(flightKey, work);
    return work;
  };

  if (!forceRefresh) {
    // 1) L1 In-Memory Cache (instant, ~0ms)
    const mem = sectionCache.get(section);
    if (mem && mem.date === ctx.date) {
      if (now < mem.freshUntil) {
        return {
          section,
          updatedAt: mem.updatedAt,
          data: mem.data as DailyFeedPayload["categories"][K],
          cacheStatus: "HIT-MEMORY",
        };
      }
      if (mem.isLive && now < mem.staleUntil) {
        void runInBackground(fetchAndStore());
        return {
          section,
          updatedAt: mem.updatedAt,
          data: mem.data as DailyFeedPayload["categories"][K],
          cacheStatus: "STALE-REVALIDATING",
        };
      }
    }

    // 2) L2 Cloudflare Edge Cache (persists across Worker isolates in the same PoP)
    const edge = await readEdgeSectionCache(section, ctx.date);
    if (edge) {
      sectionCache.set(section, edge);
      if (now < edge.freshUntil) {
        return {
          section,
          updatedAt: edge.updatedAt,
          data: edge.data as DailyFeedPayload["categories"][K],
          cacheStatus: "HIT-EDGE",
        };
      }
      if (edge.isLive && now < edge.staleUntil) {
        void runInBackground(fetchAndStore());
        return {
          section,
          updatedAt: edge.updatedAt,
          data: edge.data as DailyFeedPayload["categories"][K],
          cacheStatus: "STALE-REVALIDATING",
        };
      }
    }
  }

  const fresh = await fetchAndStore();
  return {
    section,
    updatedAt: fresh.updatedAt,
    data: fresh.data as DailyFeedPayload["categories"][K],
    cacheStatus: "MISS",
  };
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

  const [techRes, weiboRes, economyRes, musicRes, moviesRes, booksRes, gamesRes] =
    await Promise.all([
      getCategorySection("tech", forceRefresh),
      getCategorySection("weibo", forceRefresh),
      getCategorySection("economy", forceRefresh),
      getCategorySection("music", forceRefresh),
      getCategorySection("movies", forceRefresh),
      getCategorySection("books", forceRefresh),
      getCategorySection("games", forceRefresh),
    ]);

  const tech = techRes.data;
  const weibo = weiboRes.data;
  const economy = economyRes.data;
  const music = musicRes.data;
  const movies = moviesRes.data;
  const books = booksRes.data;
  const games = gamesRes.data;

  const painting = getDailyPainting(ctx.dayOfYear);

  const liveCategoriesCount = [
    tech.sourceStatus,
    weibo.sourceStatus,
    economy.sourceStatus,
    music.sourceStatus,
    movies.sourceStatus,
    books.sourceStatus,
    games.sourceStatus,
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
      economy,
      music,
      movies,
      books,
      games,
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
    `## 热门图书 · ${feed.monthLabel} 豆瓣每月热门榜`,
    ...feed.categories.books.items
      .slice(0, 5)
      .map(
        (item) =>
          `${item.rank}. 《${item.title}》 — ${item.author}（豆瓣 ${item.doubanScore.toFixed(1)} 分）`
      ),
    "",
    `## 热门游戏 · ${feed.monthLabel} Steam 当月热门新游`,
    ...feed.categories.games.items
      .slice(0, 5)
      .map(
        (item) =>
          `${item.rank}. 《${item.title}》 — ${item.reviewLabel}（${item.positivePercent}% / ${item.reviewCount.toLocaleString()} 评 · ${item.priceText}）`
      ),
    "",
    `## 审美积累 · 今日名画：${p.title}（${p.artist}，${p.year}）`,
    `**故事**：${p.story}`,
    `**解析**：${p.analysis}`,
  ];

  return lines.join("\n");
}
