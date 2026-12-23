import { XMLParser } from "fast-xml-parser";
import { GlobalVideoItem, SourceStatus } from "../types";
import { getFallbackGlobalVideos } from "./fallback";
import { stripHtml } from "./filters";
import { fetchWithTimeout } from "./rss";
import { hasChinese, runWorkersAiNumbered, translateBatchToChinese } from "./translate";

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
  descriptionSnippet?: string;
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
        const snippetRuns =
          (
            vr.detailedMetadataSnippets as
              | Array<{ snippetText?: { runs?: Array<{ text?: string }> } }>
              | undefined
          )?.[0]?.snippetText?.runs ??
          (vr.descriptionSnippet as { runs?: Array<{ text?: string }> } | undefined)?.runs;
        const descriptionSnippet = (snippetRuns ?? [])
          .map((r) => r.text ?? "")
          .join("")
          .replace(/https?:\/\/\S+/g, "")
          .replace(/#\S+/g, "")
          .replace(/\s+/g, " ")
          .trim();

        if (title && duration) {
          list.push({
            videoId: vr.videoId,
            title: title.trim(),
            channel,
            viewText,
            viewNum: parseNumericSuffix(viewText),
            duration,
            publishedTime,
            descriptionSnippet: descriptionSnippet || undefined,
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
      1000
    );
    return res.ok;
  } catch {
    return true;
  }
}

async function fetchTopYoutubeForQuery(query: string): Promise<YtParsedVideo | null> {
  try {
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&sp=EgIIAw%3D%3D&gl=US&hl=en`;
    const res = await fetchWithTimeout(url, 1800, {
      "Accept-Language": "en-US,en;q=0.9",
    });
    if (!res.ok) return null;
    const html = await res.text();
    const candidates = extractYoutubeVideosFromHtml(html, 6).sort(
      (a, b) => b.viewNum - a.viewNum
    );
    const top2 = candidates.slice(0, 2);
    if (top2.length === 0) return null;
    const checks = await Promise.all(top2.map((c) => isYoutubeEmbeddable(c.videoId)));
    const okIdx = checks.findIndex(Boolean);
    return okIdx >= 0 ? top2[okIdx] : top2[0];
  } catch {
    return null;
  }
}

async function fetchYoutubeTrendingNewsVideos(): Promise<YtParsedVideo[]> {
  try {
    const res = await fetchWithTimeout(
      "https://www.youtube.com/news?gl=US&hl=en",
      1800,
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
      descriptionSnippet?: string;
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
        descriptionSnippet: yt.descriptionSnippet,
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
        descriptionSnippet: yt.descriptionSnippet,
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

    // Batch generate concise Chinese titles + highlight summaries via Workers AI (separate delimiter `|||`)
    const prompts = candidates.map((c) =>
      [
        `视频原标题：${c.originalTitle.replace(/\|/g, " - ")}`,
        c.descriptionSnippet ? `视频简介：${c.descriptionSnippet.slice(0, 120)}` : "",
        `关联热词：${c.trendKeyword}`,
        c.relatedNewsTitle ? `新闻线索：${c.relatedNewsTitle}` : "",
        `频道：${c.channel}`,
      ]
        .filter(Boolean)
        .join("；")
    );

    const aiMap = await runWorkersAiNumbered(
      "你是一位资深国际视频新闻编辑。请把下面以 [1]、[2]... 编号的每条全球热门视频/热搜条目，分别输出一行「自然通顺的简体中文标题 ||| 看点摘要：35-65字说清视频讲了什么及全球大众关注原因」。专有名词或人名务必准确（不确定译名可保留英文原名，但标题主体必须是中文）。严格保留 [1]、[2]... 编号，每条仅一行，并用三个竖线「|||」分隔标题和摘要。",
      prompts,
      680,
      0.25,
      4000
    );

    // Guarantee Chinese titles & grounded summaries even if Workers AI daily free quota was reached
    const missingIdx = candidates
      .map((_, idx) => idx)
      .filter((idx) => {
        const line = aiMap?.get(idx + 1) || "";
        const firstPart = line.split("|||")[0]?.trim() || "";
        return !hasChinese(firstPart);
      });

    let translatedTitleMap = new Map<number, string>();
    let translatedNewsMap = new Map<number, string>();
    let translatedSnippetMap = new Map<number, string>();
    let translatedKwMap = new Map<number, string>();

    if (missingIdx.length > 0) {
      const batchTexts: string[] = [];
      const slots: Array<{ idx: number; kind: "title" | "news" | "snippet" | "kw" }> = [];
      for (const idx of missingIdx) {
        const c = candidates[idx];
        batchTexts.push(c.originalTitle);
        slots.push({ idx, kind: "title" });
        if (c.relatedNewsTitle) {
          batchTexts.push(c.relatedNewsTitle);
          slots.push({ idx, kind: "news" });
        }
        if (c.descriptionSnippet) {
          batchTexts.push(c.descriptionSnippet.slice(0, 180));
          slots.push({ idx, kind: "snippet" });
        }
        if (c.trendKeyword && c.trendKeyword !== c.channel) {
          batchTexts.push(c.trendKeyword);
          slots.push({ idx, kind: "kw" });
        }
      }

      const translatedAll = await translateBatchToChinese(batchTexts);
      slots.forEach((s, pos) => {
        const val = translatedAll[pos]?.trim();
        if (!val) return;
        if (s.kind === "title") translatedTitleMap.set(s.idx, val);
        else if (s.kind === "news") translatedNewsMap.set(s.idx, val);
        else if (s.kind === "snippet") translatedSnippetMap.set(s.idx, val);
        else if (s.kind === "kw") translatedKwMap.set(s.idx, val);
      });
    }

    const trimHighlight = (text: string, maxLen = 78) => {
      const clean = text.replace(/\s+/g, " ").trim();
      if (clean.length <= maxLen) return clean;
      const cut = clean.slice(0, maxLen);
      const punc = Math.max(cut.lastIndexOf("。"), cut.lastIndexOf("；"), cut.lastIndexOf("，"));
      if (punc >= Math.floor(maxLen * 0.55)) {
        return cut.slice(0, punc + 1);
      }
      return `${cut}…`;
    };

    const hasTopicOverlap = (c: RawCandidate): boolean => {
      const words = c.trendKeyword
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 4 && !["with", "from", "that", "this", "news", "video", "details", "report"].includes(w));
      if (words.length === 0) return false;
      const target = `${c.originalTitle} ${c.descriptionSnippet ?? ""}`.toLowerCase();
      return words.some((w) => target.includes(w));
    };

    const items: GlobalVideoItem[] = candidates.map((c, idx) => {
      const line = aiMap?.get(idx + 1) || "";
      const hasAiDelim = line.includes("|||");
      const parts = hasAiDelim ? line.split("|||") : line.split(/[｜|]/);
      const aiTitle = parts[0]?.trim() || "";
      const aiRawSummary = parts.slice(1).join(" ").trim();

      const cnTitle = hasChinese(aiTitle)
        ? aiTitle
        : translatedTitleMap.get(idx) || aiTitle || c.originalTitle;

      let highlightSummary = "";
      if (aiRawSummary && hasChinese(aiRawSummary)) {
        highlightSummary = aiRawSummary.startsWith("看点摘要")
          ? aiRawSummary
          : `看点摘要：${aiRawSummary}`;
      } else {
        const cnNews = translatedNewsMap.get(idx);
        const cnSnippet = translatedSnippetMap.get(idx);
        const cnKw = translatedKwMap.get(idx) || c.trendKeyword;
        const topicAligned = hasTopicOverlap(c);
        if (cnSnippet && topicAligned && cnNews && !cnNews.startsWith(cnSnippet.slice(0, 12))) {
          highlightSummary = `看点摘要：${trimHighlight(cnSnippet, 54)}（关联热搜「${cnKw}」）。`;
        } else if (cnSnippet) {
          highlightSummary = `看点摘要：${trimHighlight(cnSnippet, 82)}`;
        } else if (topicAligned && cnNews) {
          highlightSummary = `看点摘要：${trimHighlight(cnNews, 68)}（热搜焦点「${cnKw}」）。`;
        } else {
          highlightSummary = `看点摘要：本期视频聚焦「${trimHighlight(cnTitle, 48)}」，由 ${c.channel} 发布（${c.viewCount}）。`;
        }
      }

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
