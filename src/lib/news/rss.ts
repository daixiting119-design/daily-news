import { XMLParser } from "fast-xml-parser";
import { stripHtml } from "./filters";

export interface RssEntry {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  source: string;
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  trimValues: true,
});

const DEFAULT_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/rss+xml, application/xml, text/xml, application/json, */*",
  "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
};

export async function fetchWithTimeout(
  url: string,
  timeoutMs = 5500,
  extraHeaders?: Record<string, string>
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      headers: { ...DEFAULT_HEADERS, ...extraHeaders },
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchRssFeed(
  url: string,
  fallbackSource = "新闻源",
  timeoutMs = 5500
): Promise<RssEntry[]> {
  try {
    const res = await fetchWithTimeout(url, timeoutMs);
    if (!res.ok) return [];
    const xml = await res.text();
    if (!xml || xml.length < 40) return [];

    const parsed = xmlParser.parse(xml);
    const channelItems = parsed?.rss?.channel?.item ?? parsed?.feed?.entry ?? [];
    const rawItems = Array.isArray(channelItems) ? channelItems : [channelItems];

    const results: RssEntry[] = [];
    for (const item of rawItems) {
      if (!item) continue;
      let rawTitle =
        typeof item.title === "string"
          ? item.title
          : item.title?.["#text"] ?? "";
      rawTitle = stripHtml(String(rawTitle));
      if (!rawTitle) continue;

      let source = fallbackSource;
      if (typeof item.source === "string" && item.source.trim()) {
        source = item.source.trim();
      } else if (item.source?.["#text"]) {
        source = String(item.source["#text"]).trim();
      }

      // Google News titles often end with " - SourceName"
      const dashIdx = rawTitle.lastIndexOf(" - ");
      if (dashIdx > 8 && dashIdx > rawTitle.length - 24) {
        const possibleSource = rawTitle.slice(dashIdx + 3).trim();
        if (possibleSource.length >= 2 && possibleSource.length <= 20) {
          if (source === fallbackSource) {
            source = possibleSource;
          }
          rawTitle = rawTitle.slice(0, dashIdx).trim();
        }
      }

      const rawLink =
        typeof item.link === "string"
          ? item.link
          : item.link?.["@_href"] ?? item.guid ?? "";

      const rawDesc =
        typeof item.description === "string"
          ? item.description
          : item.summary?.["#text"] ??
            item.description?.["#text"] ??
            item.summary ??
            "";

      const pubDate = String(
        item.pubDate ?? item.published ?? item.updated ?? new Date().toISOString()
      );

      results.push({
        title: rawTitle,
        link: String(rawLink).trim(),
        description: stripHtml(String(rawDesc)),
        pubDate,
        source,
      });
    }

    return results;
  } catch {
    return [];
  }
}

export function buildGoogleNewsRssUrl(query: string): string {
  const encoded = encodeURIComponent(query);
  return `https://news.google.com/rss/search?q=${encoded}&hl=zh-CN&gl=CN&ceid=CN:zh-Hans`;
}

export function dedupeByTitle<T extends { title: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const key = item.title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]/gu, "")
      .slice(0, 24);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}
