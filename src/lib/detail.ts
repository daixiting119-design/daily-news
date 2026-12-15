import {
  DailyFeedPayload,
  NewsCategoryId,
} from "./types";

export const FEED_CACHE_KEY = "daily-news-pulse:feed-cache";
export const VIEW_STATE_KEY = "daily-news-pulse:view-state";

export function buildArticleDetailHref(
  category: NewsCategoryId,
  id: string,
  extra?: { title?: string; url?: string; source?: string }
): string {
  const params = new URLSearchParams({
    c: category,
    id,
  });
  if (extra?.title) params.set("title", extra.title);
  if (extra?.url) params.set("url", extra.url);
  if (extra?.source) params.set("source", extra.source);
  return `/article?${params.toString()}`;
}

export interface FoundFeedItem {
  category: NewsCategoryId;
  categoryLabel: string;
  item: unknown;
}

export function findItemInFeed(
  feed: DailyFeedPayload | null | undefined,
  id: string,
  preferredCategory?: string | null
): FoundFeedItem | null {
  if (!feed || !id) return null;

  const searchOrder: NewsCategoryId[] = preferredCategory
    ? [
        preferredCategory as NewsCategoryId,
        "tech",
        "weibo",
        "global",
        "videos",
        "economy",
        "music",
        "movies",
        "aesthetics",
      ]
    : ["tech", "weibo", "global", "videos", "economy", "music", "movies", "aesthetics"];

  const visited = new Set<NewsCategoryId>();
  for (const cat of searchOrder) {
    if (visited.has(cat)) continue;
    visited.add(cat);

    if (cat === "tech") {
      const hit = feed.categories.tech.items.find((x) => x.id === id);
      if (hit) return { category: "tech", categoryLabel: "科技前沿", item: hit };
    } else if (cat === "weibo") {
      const hit = feed.categories.weibo.items.find((x) => x.id === id);
      if (hit) return { category: "weibo", categoryLabel: "微博热搜", item: hit };
    } else if (cat === "global") {
      const hit = feed.categories.global.items.find((x) => x.id === id);
      if (hit) return { category: "global", categoryLabel: "全球热帖", item: hit };
    } else if (cat === "videos") {
      const hit = feed.categories.videos?.items.find((x) => x.id === id);
      if (hit) return { category: "videos", categoryLabel: "全球热门视频", item: hit };
    } else if (cat === "economy") {
      const hit = feed.categories.economy.items.find((x) => x.id === id);
      if (hit) return { category: "economy", categoryLabel: "国内经济", item: hit };
    } else if (cat === "music") {
      const hit = feed.categories.music.items.find((x) => x.id === id);
      if (hit) return { category: "music", categoryLabel: "音乐新声", item: hit };
    } else if (cat === "movies") {
      const allMovies = [
        ...feed.categories.movies.allTop5,
        ...feed.categories.movies.byType.电影,
        ...feed.categories.movies.byType.电视剧,
        ...feed.categories.movies.byType.动漫,
      ];
      const hit = allMovies.find((x) => x.id === id);
      if (hit) return { category: "movies", categoryLabel: "当月影视", item: hit };
    } else if (cat === "aesthetics") {
      const p = feed.categories.aesthetics.painting;
      if (p && p.id === id) {
        return { category: "aesthetics", categoryLabel: "审美积累", item: p };
      }
    }
  }

  return null;
}
