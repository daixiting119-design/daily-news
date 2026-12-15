import { XMLParser } from "fast-xml-parser";
import { GlobalVideoItem, SourceStatus } from "../types";
import { getFallbackGlobalVideos } from "./fallback";
import { stripHtml } from "./filters";
import { fetchWithTimeout } from "./rss";
import { runWorkersAiNumbered, translateBatchToChinese } from "./translate";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  trimValues: true,
});

interface GoogleTrendEntry {
  keyword: string;
  region: string;
  trafficLabel: string;
  trafficNum: number;
  newsTitle: string;
  newsUrl: string;
  newsSource: string;
  pictureUrl?: string;
}

interface YtParsedVideo {
  videoId: string;
  title: string;
  channel: string;
  viewText: string;
  viewNum: number;
  duration: string;
  publishedTime: string;
}

function parseNumericSuffix(raw: string): number {
  const clean = raw.replace(/[,+\s]/g, "").toUpperCase();
  const num = Number.parseFloat(clean) || 0;
  if (clean.includes("M")) return num * 1_000_000;
  if (clean.includes("K")) return num * 1_000;
  return num;
}

function formatChineseViews(raw: string, viewNum: number): string {
  if (!raw || viewNum <= 0) return "热门观看";
  if (viewNum >= 100_000_000) return `${(viewNum / 100_000_000).toFixed(1)}亿次播放`;
  if (viewNum >= 10_000) return `${Math.round(viewNum / 10_000)}万次播放`;
  return `${Math.round(viewNum).toLocaleString()}次播放`;
}

async function fetchGoogleTrendsByGeo(geo: "US" | "GB"): Promise<GoogleTrendEntry[]> {
  try {
    const res = await fetchWithTimeout(
      `https://trends.google.com/trending/rss?geo=${geo}`,
      2500
    );
    if (!res.ok) return [];
    const xml = await res.text();
    const parsed = xmlParser.parse(xml);
    const rawItems = parsed?.rss?.channel?.item;
    const list = Array.isArray(rawItems) ? rawItems : rawItems ? [rawItems] : [];

    const out: GoogleTrendEntry[] = [];
    for (const item of list) {
      const keyword = stripHtml(String(item?.title ?? "")).trim();
      if (!keyword) continue;
      const trafficLabel = String(item?.["ht:approx_traffic"] ?? "100+").trim();
      const newsRaw = item?.["ht:news_item"];
      const firstNews = Array.isArray(newsRaw) ? newsRaw[0] : newsRaw;

      out.push({
        keyword,
        region: geo,
        trafficLabel,
        trafficNum: parseNumericSuffix(trafficLabel),
        newsTitle: stripHtml(String(firstNews?.["ht:news_item_title"] ?? "")),
        newsUrl: String(firstNews?.["ht:news_item_url"] ?? "").trim(),
        newsSource: stripHtml(String(firstNews?.["ht:news_item_source"] ?? "")),
        pictureUrl: String(item?.["ht:picture"] ?? "").trim() || undefined,
      });
    }
    return out;
  } catch {
    return [];
  }
}

function extractYoutubeVideosFromHtml(html: string, limit = 8): YtParsedVideo[] {
  const m = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!m?.[1]) return [];
  try {
    const data = JSON.parse(m[1]);
    const list: YtParsedVideo[] = [];
    const seenIds = new Set<string>();

    const walk = (node: unknown, depth = 0) => {
      if (!node || typeof node !== "object" || depth > 26 || list.length >= 20) return;
      const obj = node as Record<string, unknown>;
      const vr = obj.videoRenderer as Record<string, unknown> | undefined;
      if (vr && typeof vr.videoId === "string" && !seenIds.has(vr.videoId)) {
        seenIds.add(vr.videoId);
        const titleRuns = (vr.title as { runs?: Array<{ text?: string }> })?.runs;
        const title =
          titleRuns?.[0]?.text ||
          (vr.title as { simpleText?: string })?.simpleText ||
          "";
        const ownerRuns = (vr.ownerText as { runs?: Array<{ text?: string }> })?.runs;
        const channel = ownerRuns?.[0]?.text || "YouTube 频道";
        const viewText =
          (vr.shortViewCountText as { simpleText?: string })?.simpleText ||
          (vr.viewCountText as { simpleText?: string })?.simpleText ||
          "";
        const duration =
          (vr.lengthText as { simpleText?: string })?.simpleText || "";
        const publishedTime =
          (vr.publishedTimeText as { simpleText?: string })?.simpleText || "";

        if (title && duration) {
          list.push({
            videoId: vr.videoId,
            title: title.trim(),
            channel,
            viewText,
            viewNum: parseNumericSuffix(viewText),
            duration,
            publishedTime,
          });
        }
      }

      if (Array.isArray(node)) {
        for (const child of node) walk(child, depth + 1);
      } else {
        for (const val of Object.values(obj)) walk(val, depth + 1);
      }
    };

    walk(data);
    return list.slice(0, limit);
  } catch {
    return [];
  }
}

async function isYoutubeEmbeddable(videoId: string): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      )}&format=json`,
      1600
    );
    return res.ok;
  } catch {
    return true;
  }
}

async function fetchTopYoutubeForQuery(query: string): Promise<YtParsedVideo | null> {
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIIAw%3D%3D&gl=US&hl=en`;
    const res = await fetchWithTimeout(url, 2600, {
      "Accept-Language": "en-US,en;q=0.9",
    });
    if (!res.ok) return null;
    const html = await res.text();
    const candidates = extractYoutubeVideosFromHtml(html, 6).sort(
      (a, b) => b.viewNum - a.viewNum
    );
    for (const candidate of candidates.slice(0, 3)) {
      if (await isYoutubeEmbeddable(candidate.videoId)) {
        return candidate;
      }
    }
    return candidates[0] ?? null;
  } catch {
    return null;
  }
}

async function fetchYoutubeTrendingNewsVideos(): Promise<YtParsedVideo[]> {
  try {
    const res = await fetchWithTimeout(
      "https://www.youtube.com/news?gl=US&hl=en",
      2800,
      {
        "Accept-Language": "en-US,en;q=0.9",
      }
    );
    if (!res.ok) return [];
    const html = await res.text();
    return extractYoutubeVideosFromHtml(html, 16).sort(
      (a, b) => b.viewNum - a.viewNum
    );
  } catch {
    return [];
  }
}

export async function fetchGlobalTrendingVideos(): Promise<{
  items: GlobalVideoItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  try {
    const [usTrends, gbTrends, ytNewsList] = await Promise.all([
      fetchGoogleTrendsByGeo("US"),
      fetchGoogleTrendsByGeo("GB"),
      fetchYoutubeTrendingNewsVideos(),
    ]);

    // Merge & deduplicate Google Trends (US + GB), sorted by search spike volume
    const seenKw = new Set<string>();
    const combinedTrends = [...usTrends, ...gbTrends]
      .sort((a, b) => b.trafficNum - a.trafficNum)
      .filter((t) => {
        const key = t.keyword.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, "");
        if (!key || seenKw.has(key)) return false;
        seenKw.add(key);
        return true;
      })
      .slice(0, 5);

    // Match top 5 Google Trends to top weekly YouTube videos in parallel
    const matchedVideos = await Promise.all(
      combinedTrends.map((t) => fetchTopYoutubeForQuery(t.keyword))
    );

    interface RawCandidate {
      originalTitle: string;
      trendKeyword: string;
      trendRegion: string;
      searchHeat: string;
      videoId: string;
      channel: string;
      viewCount: string;
      duration: string;
      publishedTime: string;
      relatedNewsTitle?: string;
      relatedNewsUrl?: string;
      source: string;
    }

    const candidates: RawCandidate[] = [];
    const usedVideoIds = new Set<string>();
    const usedChannels = new Set<string>();

    combinedTrends.forEach((trend, idx) => {
      const yt = matchedVideos[idx];
      if (!yt || usedVideoIds.has(yt.videoId)) return;
      usedVideoIds.add(yt.videoId);
      usedChannels.add(yt.channel.toLowerCase());
      candidates.push({
        originalTitle: yt.title,
        trendKeyword: trend.keyword,
        trendRegion: `Google 全球热搜 · ${trend.region}`,
        searchHeat: `${trend.trafficLabel} 搜索飙升`,
        videoId: yt.videoId,
        channel: yt.channel,
        viewCount: formatChineseViews(yt.viewText, yt.viewNum),
        duration: yt.duration,
        publishedTime: yt.publishedTime || "本周热门",
        relatedNewsTitle: trend.newsTitle || undefined,
        relatedNewsUrl: trend.newsUrl || undefined,
        source: "Google 热搜 × YouTube",
      });
    });

    // Top up with breaking viral videos from YouTube News US chart (1 per channel for diversity)
    for (const yt of ytNewsList) {
      if (candidates.length >= 6) break;
      if (usedVideoIds.has(yt.videoId)) continue;
      const chKey = yt.channel.toLowerCase();
      if (usedChannels.has(chKey)) continue;
      usedVideoIds.add(yt.videoId);
      usedChannels.add(chKey);
      candidates.push({
        originalTitle: yt.title,
        trendKeyword: yt.channel,
        trendRegion: "YouTube 全球热点榜",
        searchHeat: "当日热播聚焦",
        videoId: yt.videoId,
        channel: yt.channel,
        viewCount: formatChineseViews(yt.viewText, yt.viewNum),
        duration: yt.duration,
        publishedTime: yt.publishedTime || "今日更新",
        source: "YouTube 当日热榜",
      });
    }

    if (candidates.length === 0) {
      return {
        items: getFallbackGlobalVideos(),
        sourceStatus: "fallback",
        fetchedFrom: "全球热门视频备份源",
      };
    }

    // Batch generate concise Chinese titles + highlight summaries via Workers AI
    const prompts = candidates.map((c) =>
      [
        `视频原标题：${c.originalTitle}`,
        `关联热词：${c.trendKeyword}`,
        c.relatedNewsTitle ? `新闻线索：${c.relatedNewsTitle}` : "",
        `频道：${c.channel}`,
      ]
        .filter(Boolean)
        .join("｜")
    );

    const aiMap = await runWorkersAiNumbered(
      "你是一位资深国际视频新闻编辑。请把下面以 [1]、[2]... 编号的每条全球热门视频/热搜条目，分别输出一行「自然通顺的简体中文标题｜看点摘要：35-65字说清全球大众为什么今天在围观这件事」。专有名词或人名务必准确（不确定译名时请直接保留英文原名，严禁瞎编中文人名）。严格保留 [1]、[2]... 编号，每条仅一行，并用中文竖线「｜」分隔标题和摘要。",
      prompts,
      1100,
      0.25
    );

    // Fallback translation if Workers AI unavailable
    const fallbackTitles = !aiMap
      ? await translateBatchToChinese(candidates.map((c) => c.originalTitle))
      : [];

    const items: GlobalVideoItem[] = candidates.map((c, idx) => {
      const line = aiMap?.get(idx + 1) || "";
      const parts = line.split(/[｜|]/);
      const cnTitle =
        parts[0]?.trim() || fallbackTitles[idx] || c.originalTitle;
      const rawSummary = parts.slice(1).join("｜").trim();
      const highlightSummary = rawSummary
        ? rawSummary.startsWith("看点摘要")
          ? rawSummary
          : `看点摘要：${rawSummary}`
        : `看点摘要：因“${c.trendKeyword}”成为今日全球热门关注焦点，${c.channel} 发布的该视频在 YouTube 获得高热度讨论。`;

      return {
        id: `vid-${c.videoId}`,
        rank: idx + 1,
        title: cnTitle,
        originalTitle: c.originalTitle,
        trendKeyword: c.trendKeyword,
        trendRegion: c.trendRegion,
        searchHeat: c.searchHeat,
        videoId: c.videoId,
        channel: c.channel,
        viewCount: c.viewCount,
        duration: c.duration,
        publishedTime: c.publishedTime,
        thumbnailUrl: `https://i.ytimg.com/vi/${c.videoId}/hqdefault.jpg`,
        highlightSummary,
        relatedNewsTitle: c.relatedNewsTitle,
        relatedNewsUrl: c.relatedNewsUrl,
        source: c.source,
        url: `https://www.youtube.com/watch?v=${c.videoId}`,
        isLive: true,
      };
    });

    return {
      items,
      sourceStatus: "live",
      fetchedFrom: "YouTube 当日热榜 + Google 全球热搜趋势（实时）",
    };
  } catch {
    return {
      items: getFallbackGlobalVideos(),
      sourceStatus: "fallback",
      fetchedFrom: "全球热门视频备份源",
    };
  }
}
