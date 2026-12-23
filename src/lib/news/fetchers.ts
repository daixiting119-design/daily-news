import {
  EconomyPolicyItem,
  GlobalHotComment,
  GlobalHotPostItem,
  MediaSubType,
  MovieMediaItem,
  MusicReleaseItem,
  SourceStatus,
  TechNewsItem,
  WeiboHotItem,
} from "../types";
import { buildPlainTechCommentariesBatch } from "./commentary";
import {
  getFallbackEconomyPolicies,
  getFallbackGlobalHotTop3,
  getFallbackMoviesByType,
  getFallbackMusicReleases,
  getFallbackTechNews,
  getFallbackWeiboTop10,
} from "./fallback";
import {
  detectAuthority,
  detectPolicyDocType,
  extractAiTags,
  isAiFrontierNews,
  isDomesticPolicyDocument,
  stripHtml,
} from "./filters";
import {
  buildGoogleNewsRssUrl,
  dedupeByTitle,
  fetchRssFeed,
  fetchWithTimeout,
} from "./rss";
import { translateBatchToChinese, translateToChinese } from "./translate";

// 1. 科技资讯（主要是 AI 的前沿动态，全部翻译为中文）
export async function fetchTechAiNews(todayIso: string): Promise<{
  items: TechNewsItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  const rssUrls = [
    "https://www.qbitai.com/feed",
    "https://www.ithome.com/rss/",
    "https://www.oschina.net/news/rss",
    buildGoogleNewsRssUrl(
      "人工智能 OR 大模型 OR OpenAI OR DeepSeek OR Claude OR Gemini OR 具身智能 when:3d"
    ),
  ];

  const rssResults = await Promise.all(
    rssUrls.map((url) => fetchRssFeed(url, "AI 科技资讯", 1800))
  );

  const rawItems: TechNewsItem[] = [];

  for (const list of rssResults) {
    for (const entry of list) {
      if (!isAiFrontierNews(entry.title, entry.description)) continue;
      rawItems.push({
        id: `tech-${Buffer.from(entry.title).toString("base64").slice(0, 14)}`,
        title: entry.title,
        summary:
          entry.description && entry.description.length > 15
            ? entry.description.slice(0, 160)
            : `来自 ${entry.source} 的 AI 前沿动态报道，点击阅读详情。`,
        commentary: "",
        source: entry.source,
        url: entry.link || "https://news.google.com/",
        publishedAt: entry.pubDate || todayIso,
        tags: extractAiTags(entry.title, entry.description),
        isLive: true,
      });
    }
  }

  // Only fall back to HN AI stories if Chinese RSS feeds returned fewer than 4 items
  if (rawItems.length < 4) {
    const hnRes = await fetchWithTimeout(
      "https://hn.algolia.com/api/v1/search_by_date?query=LLM+OR+OpenAI+OR+Anthropic+OR+DeepSeek+OR+Gemini&tags=story&hitsPerPage=6",
      2000
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);

    if (hnRes?.hits && Array.isArray(hnRes.hits)) {
      for (const hit of hnRes.hits) {
        if (!hit?.title) continue;
        const title = String(hit.title);
        if (!isAiFrontierNews(title)) continue;
        rawItems.push({
          id: `tech-hn-${hit.objectID}`,
          title,
          summary: `海外技术社区 AI 前沿热议（${hit.points ?? 0} 赞 · ${hit.num_comments ?? 0} 评论）。`,
          commentary: "",
          source: "Hacker News（中译）",
          url:
            hit.url ||
            `https://news.ycombinator.com/item?id=${encodeURIComponent(String(hit.objectID))}`,
          publishedAt: hit.created_at || todayIso,
          tags: extractAiTags(title),
          isLive: true,
        });
      }
    }
  }

  const deduped = dedupeByTitle(rawItems).slice(0, 8);

  if (deduped.length >= 3) {
    // Batch-translate any English titles/summaries and then generate per-article Workers AI commentaries
    const [cnTitles, cnSummaries] = await Promise.all([
      translateBatchToChinese(deduped.map((i) => i.title)),
      translateBatchToChinese(deduped.map((i) => i.summary)),
    ]);

    const prepared = deduped.map((item, idx) => {
      const cnTitle = cnTitles[idx] || item.title;
      const cnSummary = cnSummaries[idx] || item.summary;
      const tags = extractAiTags(cnTitle, cnSummary);
      return {
        ...item,
        title: cnTitle,
        summary: cnSummary,
        tags,
      };
    });

    const commentaries = await buildPlainTechCommentariesBatch(
      prepared.map((i) => ({
        title: i.title,
        summary: i.summary,
        tags: i.tags,
      }))
    );

    const enriched = prepared.map((item, idx) => ({
      ...item,
      commentary: commentaries[idx] || item.commentary,
    }));

    return {
      items: enriched,
      sourceStatus: "live",
      fetchedFrom: "机器之心 / 量子位 / Google News AI（AI 逐条简评）",
    };
  }

  return {
    items: getFallbackTechNews(todayIso),
    sourceStatus: "fallback",
    fetchedFrom: "精选 AI 前沿中文源",
  };
}

// 1b. 全球热帖（优先使用 Reddit OAuth；未配置 Reddit Key 时自动使用免 Key 实时 Bluesky 全站高赞前三帖 + 前三神评）
const REDDIT_USER_AGENT = "web:daily-news-pulse:v1.0 (by /u/daily_news_pulse)";

interface BskyPostView {
  uri: string;
  indexedAt?: string;
  author?: {
    handle?: string;
    displayName?: string;
  };
  record?: {
    text?: string;
    createdAt?: string;
  };
  labels?: Array<{ val?: string }>;
  likeCount?: number;
  repostCount?: number;
  replyCount?: number;
}

const BSKY_NSFW_LABELS = new Set(["porn", "sexual", "nudity", "nsfw", "graphic-media"]);
const BSKY_NSFW_REGEX = /onlyfans|nsfw|18\+|porn|nude|除毛|约炮|色情|福利姬|裸照|武器.*脸照/i;
const BSKY_PROMO_REGEX = /pinned post|this feed runs on @|expand this thread for feed info/i;

function isSafeBskyPost(p?: BskyPostView): p is BskyPostView {
  if (!p?.uri || !p?.record?.text) return false;
  if (Array.isArray(p.labels) && p.labels.some((l) => l.val && BSKY_NSFW_LABELS.has(l.val))) {
    return false;
  }
  if (BSKY_NSFW_REGEX.test(p.record.text)) return false;
  if (BSKY_PROMO_REGEX.test(p.record.text)) return false;
  return true;
}

function bskyPopularityScore(p: BskyPostView): number {
  return (p.likeCount ?? 0) + (p.repostCount ?? 0) * 3 + (p.replyCount ?? 0) * 5;
}

function isWithinHours(p: BskyPostView, maxHours: number): boolean {
  const ts = p.indexedAt || p.record?.createdAt;
  if (!ts) return true;
  const ms = Date.parse(ts);
  if (!Number.isFinite(ms)) return true;
  return Date.now() - ms <= maxHours * 3600 * 1000;
}

async function fetchBlueskyHotTop3(): Promise<{
  items: GlobalHotPostItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
} | null> {
  try {
    const whatsHotUri =
      "at://did:plc:z72i7hdynmk6r22z27h6tvur/app.bsky.feed.generator/whats-hot";
    const baseFeedUrl = `https://public.api.bsky.app/xrpc/app.bsky.feed.getFeed?feed=${encodeURIComponent(whatsHotUri)}&limit=100`;

    // Fetch page 1 of Discover (whats-hot) + official Trending Topics in parallel
    const [page1Res, trendsRes] = await Promise.all([
      fetchWithTimeout(baseFeedUrl, 1800),
      fetchWithTimeout(
        "https://public.api.bsky.app/xrpc/app.bsky.unspecced.getTrends?limit=5",
        1600
      ).catch(() => null),
    ]);

    if (!page1Res.ok) return null;

    type FeedResponse = {
      cursor?: string;
      feed?: Array<{
        post?: BskyPostView;
        reason?: { $type?: string };
      }>;
    };

    const page1Json = (await page1Res.json()) as FeedResponse;
    const candidatesByUri = new Map<string, BskyPostView>();

    const collectFeedItems = (items?: FeedResponse["feed"]) => {
      for (const entry of items ?? []) {
        if (entry.reason?.$type === "app.bsky.feed.defs#reasonPin") continue;
        const p = entry.post;
        if (isSafeBskyPost(p) && !candidatesByUri.has(p.uri)) {
          candidatesByUri.set(p.uri, p);
        }
      }
    };

    collectFeedItems(page1Json.feed);

    // Build top trending-topic feed URLs (at most 3 active trends)
    const trendFeedPromises: Promise<FeedResponse | null>[] = [];
    if (trendsRes?.ok) {
      const trendsJson = (await trendsRes.json()) as {
        trends?: Array<{ link?: string; postCount?: number }>;
      };
      const trendLinks = (trendsJson.trends ?? [])
        .sort((a, b) => (b.postCount ?? 0) - (a.postCount ?? 0))
        .slice(0, 3);
      for (const t of trendLinks) {
        const match = t.link?.match(/\/profile\/([^/]+)\/feed\/([^/]+)/);
        if (!match) continue;
        const atUri = `at://${match[1]}/app.bsky.feed.generator/${match[2]}`;
        const url = `https://public.api.bsky.app/xrpc/app.bsky.feed.getFeed?feed=${encodeURIComponent(atUri)}&limit=40`;
        trendFeedPromises.push(
          fetchWithTimeout(url, 1600)
            .then((r) => (r.ok ? (r.json() as Promise<FeedResponse>) : null))
            .catch(() => null)
        );
      }
    }

    // Fetch 1 extra page of whats-hot (200 posts + 3 trend feeds = ~320 posts) in parallel with trend feeds
    const paginateWhatsHot = async () => {
      const cursor = page1Json.cursor;
      if (!cursor) return;
      const res = await fetchWithTimeout(
        `${baseFeedUrl}&cursor=${encodeURIComponent(cursor)}`,
        1600
      ).catch(() => null);
      if (!res?.ok) return;
      const json = (await res.json()) as FeedResponse;
      collectFeedItems(json.feed);
    };

    const [, ...trendFeeds] = await Promise.all([
      paginateWhatsHot(),
      ...trendFeedPromises,
    ]);
    for (const tf of trendFeeds) {
      collectFeedItems(tf?.feed);
    }

    const basePool = Array.from(candidatesByUri.values()).filter((p) => {
      const text = p.record?.text?.trim() ?? "";
      return text.length >= 20 && isWithinHours(p, 72);
    });

    // Prefer genuinely viral posts sorted BEFORE author deduplication
    const tier1 = basePool.filter(
      (p) => (p.likeCount ?? 0) >= 1500 && (p.replyCount ?? 0) >= 10
    );
    const tier2 = basePool.filter(
      (p) => (p.likeCount ?? 0) >= 300 && (p.replyCount ?? 0) >= 5
    );
    const tier3 = basePool.filter((p) => (p.replyCount ?? 0) >= 3);

    const rankedPool = (
      tier1.length >= 3 ? tier1 : tier2.length >= 3 ? tier2 : tier3
    ).sort((a, b) => bskyPopularityScore(b) - bskyPopularityScore(a));

    const seenAuthors = new Set<string>();
    const topPosts: BskyPostView[] = [];
    for (const p of rankedPool) {
      const handle = p.author?.handle ?? "";
      if (handle && seenAuthors.has(handle)) continue;
      if (handle) seenAuthors.add(handle);
      topPosts.push(p);
      if (topPosts.length >= 3) break;
    }

    if (topPosts.length === 0) return null;

    const threads = await Promise.all(
      topPosts.map((p) =>
        fetchWithTimeout(
          `https://public.api.bsky.app/xrpc/app.bsky.feed.getPostThread?uri=${encodeURIComponent(p.uri)}&depth=1`,
          1600
        )
          .then((r) =>
            r.ok
              ? (r.json() as Promise<{
                  thread?: { replies?: Array<{ post?: BskyPostView }> };
                }>)
              : null
          )
          .catch(() => null)
      )
    );

    const rawCommentsPerPost = threads.map((t) =>
      (t?.thread?.replies ?? [])
        .map((r) => r.post)
        .filter(
          (c): c is BskyPostView =>
            isSafeBskyPost(c) && (c.record?.text?.trim().length ?? 0) >= 6
        )
        .sort((a, b) => (b.likeCount ?? 0) - (a.likeCount ?? 0))
        .slice(0, 3)
        .map((c) => {
          const clean = c.record!.text!.replace(/\s+/g, " ").trim();
          return {
            id: `bsky-c-${c.uri.split("/").pop() ?? Math.random().toString(36).slice(2)}`,
            author: c.author?.displayName?.trim() || c.author?.handle || "用户",
            score: c.likeCount ?? 0,
            text: clean.length > 200 ? `${clean.slice(0, 200)}...` : clean,
            replyCount: c.replyCount ?? 0,
          };
        })
    );

    // Prepare single batch translation for all 3 posts + their 3 replies
    const allStrings: string[] = [];
    const slotMap: Array<{
      postIdx: number;
      cIdx: number;
    }> = [];

    topPosts.forEach((p, postIdx) => {
      const cleanPost = (p.record?.text ?? "").replace(/\s+/g, " ").trim();
      const postText =
        cleanPost.length > 220 ? `${cleanPost.slice(0, 220)}...` : cleanPost;
      allStrings.push(postText);
      slotMap.push({ postIdx, cIdx: -1 });

      (rawCommentsPerPost[postIdx] ?? []).forEach((c, cIdx) => {
        allStrings.push(c.text);
        slotMap.push({ postIdx, cIdx });
      });
    });

    const translatedAll = await translateBatchToChinese(allStrings);

    const posts: GlobalHotPostItem[] = topPosts.map((p, idx) => {
      const postSlot = slotMap.findIndex(
        (s) => s.postIdx === idx && s.cIdx === -1
      );
      const originalTitle = (p.record?.text ?? "").replace(/\s+/g, " ").trim();
      const cnTitle =
        (postSlot >= 0 ? translatedAll[postSlot] : "") || originalTitle;
      const handle = p.author?.handle || "bsky.social";
      const authorLabel = p.author?.displayName?.trim()
        ? `${p.author.displayName.trim()} (@${handle})`
        : `@${handle}`;
      const rkey = p.uri.split("/").pop() ?? "";
      const discussionUrl = `https://bsky.app/profile/${encodeURIComponent(handle)}/post/${encodeURIComponent(rkey)}`;

      const topComments: GlobalHotComment[] = (
        rawCommentsPerPost[idx] ?? []
      ).map((c, cIdx) => {
        const cSlot = slotMap.findIndex(
          (s) => s.postIdx === idx && s.cIdx === cIdx
        );
        return {
          id: c.id,
          author: c.author,
          score: c.score,
          text: (cSlot >= 0 ? translatedAll[cSlot] : "") || c.text,
          originalText: c.text,
          replyCount: c.replyCount,
        };
      });

      return {
        id: `gh-bsky-${rkey || idx}`,
        rank: idx + 1,
        title: cnTitle,
        originalTitle,
        plainSummary: `来自 Bluesky 全球热门 · 发布者 ${authorLabel}（${(p.likeCount ?? 0).toLocaleString()} 赞 · ${p.repostCount ?? 0} 转发）`,
        subreddit: `@${handle}`,
        platform: "Bluesky" as const,
        points: p.likeCount ?? 0,
        commentCount: p.replyCount ?? 0,
        author: handle,
        url: discussionUrl,
        discussionUrl,
        topComments,
        isLive: true,
      };
    });

    return {
      items: posts,
      sourceStatus: "live",
      fetchedFrom: "Bluesky 全球热门前三帖 + 前三高赞评论（实时）",
    };
  } catch {
    return null;
  }
}

interface RedditPostData {
  id: string;
  title?: string;
  selftext?: string;
  subreddit_name_prefixed?: string;
  score?: number;
  num_comments?: number;
  author?: string;
  url?: string;
  permalink?: string;
  over_18?: boolean;
  stickied?: boolean;
}

interface RedditCommentData {
  id?: string;
  author?: string;
  body?: string;
  score?: number;
  stickied?: boolean;
  replies?: { data?: { children?: Array<{ kind?: string }> } } | "";
}

async function getRedditOAuthToken(
  clientId: string,
  clientSecret: string
): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2400);
  try {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const res = await fetch("https://www.reddit.com/api/v1/access_token", {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Basic ${basic}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": REDDIT_USER_AGENT,
      },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { access_token?: string };
    return json?.access_token ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchGlobalHotTop3(): Promise<{
  items: GlobalHotPostItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  const clientId = process.env.REDDIT_CLIENT_ID?.trim();
  const clientSecret = process.env.REDDIT_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    const bsky = await fetchBlueskyHotTop3();
    if (bsky) return bsky;
    return {
      items: getFallbackGlobalHotTop3(),
      sourceStatus: "fallback",
      fetchedFrom: "全球社交热帖精选源",
    };
  }

  try {
    const token = await getRedditOAuthToken(clientId, clientSecret);
    if (!token) throw new Error("Reddit OAuth token failed");

    const oauthHeaders = {
      Authorization: `Bearer ${token}`,
      "User-Agent": REDDIT_USER_AGENT,
      Accept: "application/json",
    };

    const popRes = await fetchWithTimeout(
      "https://oauth.reddit.com/r/popular/top?t=day&limit=15&raw_json=1",
      2500,
      oauthHeaders
    );
    if (!popRes.ok) throw new Error(`Reddit popular ${popRes.status}`);

    const popJson = (await popRes.json()) as {
      data?: { children?: Array<{ data?: RedditPostData }> };
    };

    const topPosts = (popJson.data?.children ?? [])
      .map((c) => c.data)
      .filter(
        (p): p is RedditPostData =>
          Boolean(p?.id && p?.title && p?.permalink) &&
          !p?.over_18 &&
          !p?.stickied
      )
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, 3);

    if (topPosts.length === 0) throw new Error("No Reddit posts");

    // Fetch Top 3 comments per post in parallel
    const commentBatches = await Promise.all(
      topPosts.map(async (p) => {
        try {
          const cRes = await fetchWithTimeout(
            `https://oauth.reddit.com${p.permalink}.json?sort=top&limit=12&raw_json=1`,
            2400,
            oauthHeaders
          );
          if (!cRes.ok) return [];
          const cJson = (await cRes.json()) as Array<{
            data?: { children?: Array<{ kind?: string; data?: RedditCommentData }> };
          }>;
          const rawComments = cJson?.[1]?.data?.children ?? [];
          return rawComments
            .filter((node) => node.kind === "t1" && node.data)
            .map((node) => node.data!)
            .filter((c) => {
              const body = stripHtml(String(c.body ?? ""));
              return (
                !c.stickied &&
                c.author !== "AutoModerator" &&
                body !== "[deleted]" &&
                body !== "[removed]" &&
                body.length >= 12
              );
            })
            .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
            .slice(0, 3)
            .map((c) => {
              const clean = stripHtml(String(c.body ?? ""));
              return {
                id: `rd-c-${c.id ?? Math.random().toString(36).slice(2)}`,
                author: String(c.author || "redditor"),
                score: c.score ?? 0,
                text: clean.length > 220 ? `${clean.slice(0, 220)}...` : clean,
                replyCount:
                  typeof c.replies === "object" && c.replies?.data?.children
                    ? c.replies.data.children.length
                    : 0,
              };
            });
        } catch {
          return [];
        }
      })
    );

    // Prepare batch translation: title + plain context + 3 comments
    const allStrings: string[] = [];
    const slotMap: Array<{
      postIdx: number;
      kind: "title" | "body" | "comment";
      cIdx: number;
    }> = [];

    topPosts.forEach((p, postIdx) => {
      allStrings.push(String(p.title));
      slotMap.push({ postIdx, kind: "title", cIdx: -1 });

      const bodyClean = stripHtml(String(p.selftext ?? "")).slice(0, 140);
      if (bodyClean.length >= 12) {
        allStrings.push(bodyClean);
        slotMap.push({ postIdx, kind: "body", cIdx: -1 });
      }

      (commentBatches[postIdx] ?? []).forEach((c, cIdx) => {
        allStrings.push(c.text);
        slotMap.push({ postIdx, kind: "comment", cIdx });
      });
    });

    const translatedAll = await translateBatchToChinese(allStrings);

    const posts: GlobalHotPostItem[] = topPosts.map((p, idx) => {
      const titleIdx = slotMap.findIndex(
        (s) => s.postIdx === idx && s.kind === "title"
      );
      const bodyIdx = slotMap.findIndex(
        (s) => s.postIdx === idx && s.kind === "body"
      );
      const originalTitle = String(p.title);
      const cnTitle = (titleIdx >= 0 ? translatedAll[titleIdx] : "") || originalTitle;
      const subreddit = p.subreddit_name_prefixed || "r/popular";
      const cnBody = bodyIdx >= 0 ? translatedAll[bodyIdx] : "";
      const plainSummary = cnBody
        ? `来自 ${subreddit}：${cnBody}`
        : `来自 ${subreddit} 的当日高赞热帖（${(p.score ?? 0).toLocaleString()} 赞 · ${p.num_comments ?? 0} 条讨论）。`;

      const topComments: GlobalHotComment[] = (commentBatches[idx] ?? []).map(
        (c, cIdx) => {
          const cSlot = slotMap.findIndex(
            (s) => s.postIdx === idx && s.kind === "comment" && s.cIdx === cIdx
          );
          return {
            id: c.id,
            author: c.author,
            score: c.score,
            text: (cSlot >= 0 ? translatedAll[cSlot] : "") || c.text,
            originalText: c.text,
            replyCount: c.replyCount,
          };
        }
      );

      const discussionUrl = `https://www.reddit.com${p.permalink}`;

      return {
        id: `gh-rd-${p.id}`,
        rank: idx + 1,
        title: cnTitle,
        originalTitle,
        plainSummary,
        subreddit,
        platform: "Reddit" as const,
        points: p.score ?? 0,
        commentCount: p.num_comments ?? 0,
        author: String(p.author || "redditor"),
        url: p.url || discussionUrl,
        discussionUrl,
        topComments,
        isLive: true,
      };
    });

    return {
      items: posts,
      sourceStatus: "live",
      fetchedFrom: "Reddit 全站今日前三热帖 + 前三神评（OAuth 实时）",
    };
  } catch {
    const bsky = await fetchBlueskyHotTop3();
    if (bsky) return bsky;
    return {
      items: getFallbackGlobalHotTop3(),
      sourceStatus: "fallback",
      fetchedFrom: "全球社交热帖精选源",
    };
  }
}

// 2. 微博热搜（综合排名前十）
export async function fetchWeiboHotTop10(todayIso: string): Promise<{
  items: WeiboHotItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  try {
    const res = await fetchWithTimeout(
      "https://weibo.com/ajax/side/hotSearch",
      2200,
      {
        Referer: "https://weibo.com/",
        "X-Requested-With": "XMLHttpRequest",
      }
    );
    if (res.ok) {
      const json = await res.json();
      const realtime = json?.data?.realtime;
      if (Array.isArray(realtime) && realtime.length > 0) {
        const cleanList = realtime
          .filter(
            (item: Record<string, unknown>) =>
              item &&
              typeof item.word === "string" &&
              !item.is_ad &&
              !item.ad_channel
          )
          .slice(0, 10);

        if (cleanList.length > 0) {
          const mapped: WeiboHotItem[] = cleanList.map(
            (item: Record<string, unknown>, idx: number) => {
              const word = String(item.word);
              const rawNum = Number(item.num ?? item.raw_hot ?? 0);
              const heatStr =
                rawNum >= 10000
                  ? `${(rawNum / 10000).toFixed(1)}万`
                  : rawNum > 0
                    ? `${rawNum}`
                    : `${(360 - idx * 24).toFixed(1)}万`;

              const rawLabel = String(item.label_name ?? "");
              const hotTag: WeiboHotItem["hotTag"] =
                rawLabel === "爆" ||
                rawLabel === "沸" ||
                rawLabel === "热" ||
                rawLabel === "新"
                  ? rawLabel
                  : idx === 0
                    ? "爆"
                    : idx <= 2
                      ? "热"
                      : "";

              const category = String(item.category ?? "").trim() || "综合";
              return {
                id: `wb-${idx + 1}-${Buffer.from(word).toString("base64").slice(0, 10)}`,
                rank: idx + 1,
                title: word,
                summary: `微博全站综合实时热搜第 ${idx + 1} 名（${category} · 热度 ${heatStr}）。`,
                category,
                heat: heatStr,
                hotTag,
                source: "微博热搜榜",
                url: `https://s.weibo.com/weibo?q=${encodeURIComponent(`#${word}#`)}`,
                publishedAt: todayIso,
                isLive: true,
              };
            }
          );

          return {
            items: mapped.slice(0, 10),
            sourceStatus: "live",
            fetchedFrom: "微博实时综合热搜接口",
          };
        }
      }
    }
  } catch {
    // fall through
  }

  // Secondary RSS fallback for overall hot search Top 10
  const rssEntries = await fetchRssFeed(
    buildGoogleNewsRssUrl("微博热搜 热点 OR 社会 OR 财经 OR 娱乐 when:2d"),
    "微博综合热搜",
    2200
  );
  const deduped = dedupeByTitle(rssEntries).slice(0, 10);
  if (deduped.length >= 6) {
    const tags: WeiboHotItem["hotTag"][] = ["爆", "沸", "热", "热", "新", "", "", "", "", ""];
    const items: WeiboHotItem[] = deduped.map((entry, idx) => ({
      id: `wb-rss-${idx + 1}`,
      rank: idx + 1,
      title: entry.title,
      summary:
        entry.description && entry.description.length > 12
          ? entry.description.slice(0, 130)
          : `全网热点速递，来源：${entry.source}。`,
      category: "综合",
      heat: `${(350 - idx * 25.3).toFixed(1)}万`,
      hotTag: tags[idx] ?? "",
      source: entry.source || "微博热搜",
      url:
        entry.link ||
        `https://s.weibo.com/weibo?q=${encodeURIComponent(entry.title)}`,
      publishedAt: entry.pubDate || todayIso,
      isLive: true,
    }));

    return {
      items: items.slice(0, 10),
      sourceStatus: "live",
      fetchedFrom: "微博综合热搜聚合源",
    };
  }

  return {
    items: getFallbackWeiboTop10(todayIso).slice(0, 10),
    sourceStatus: "fallback",
    fetchedFrom: "微博综合热搜 Top 10 备份源",
  };
}

// 3. 经济新闻（主要是国内重要文件）
export async function fetchEconomyPolicyNews(todayIso: string): Promise<{
  items: EconomyPolicyItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  const urls = [
    "https://www.chinanews.com.cn/rss/finance.xml",
    buildGoogleNewsRssUrl(
      "(国务院 OR 发改委 OR 央行 OR 财政部 OR 商务部 OR 工信部 OR 证监会) (印发 OR 意见 OR 通知 OR 实施方案 OR 行动计划 OR 政策文件) when:7d"
    ),
    buildGoogleNewsRssUrl("中国政府网 最新政策 OR 重要文件 经济 when:7d"),
  ];

  const batches = await Promise.all(
    urls.map((u, idx) =>
      fetchRssFeed(u, idx === 0 ? "中新网财经" : "国内政策财经", 1800)
    )
  );
  const flat = batches.flat();

  const strictPolicy = flat.filter((e) =>
    isDomesticPolicyDocument(e.title, e.description)
  );
  const broadEconomy = flat.filter((e) =>
    /政策|财政|金融|央行|发改|工信|商务|证监会|产业|经济|投资|消费|外贸|制造业|人工智能/.test(
      `${e.title} ${e.description}`
    )
  );

  const filtered = dedupeByTitle([...strictPolicy, ...broadEconomy]).slice(0, 6);

  if (filtered.length >= 3) {
    const items: EconomyPolicyItem[] = filtered.map((entry, idx) => {
      const fullText = `${entry.title} ${entry.description}`;
      const authority = detectAuthority(fullText);
      const docType = detectPolicyDocType(fullText);
      const cleanDesc =
        entry.description && entry.description.length > 16
          ? entry.description.slice(0, 180)
          : `由 ${authority} 相关口径发布的国内重点经济政策动态，建议关注配套细则与落地节奏。`;

      return {
        id: `eco-${idx + 1}-${Buffer.from(entry.title).toString("base64").slice(0, 10)}`,
        title: entry.title,
        summary: cleanDesc,
        authority,
        docType,
        keyPoints: [
          `发布机构：${authority}`,
          `文件类别：${docType} · 来源：${entry.source}`,
        ],
        source: entry.source,
        url: entry.link || "https://www.gov.cn/zhengce/zuixin/",
        publishedAt: entry.pubDate || todayIso,
        isLive: true,
      };
    });

    return {
      items,
      sourceStatus: "live",
      fetchedFrom: "国内宏观政策与部委文件聚合",
    };
  }

  return {
    items: getFallbackEconomyPolicies(todayIso),
    sourceStatus: "fallback",
    fetchedFrom: "国内重要经济文件备份源",
  };
}

// 4. 音乐资讯（只保留每日新专辑/新歌曲，接入网易云新歌榜 & 推荐新歌，支持完整歌曲播放）
interface NeteaseTrack {
  id: number;
  name: string;
  duration?: number;
  fee?: number;
  artists?: Array<{ name?: string }>;
  album?: {
    id?: number;
    name?: string;
    picUrl?: string;
    publishTime?: number;
    size?: number;
  };
}

export async function fetchMusicNewReleases(
  todayDate: string,
  year = todayDate.slice(0, 4)
): Promise<{
  items: MusicReleaseItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  const neteaseHeaders = {
    Referer: "https://music.163.com/",
    Accept: "application/json, text/plain, */*",
  };

  const collected: MusicReleaseItem[] = [];

  // Primary: NetEase Cloud Music New Songs Chart (3779629) & Personalized New Songs
  const [chartRes, newsongRes] = await Promise.all([
    fetchWithTimeout(
      "https://music.163.com/api/playlist/detail?id=3779629",
      2500,
      neteaseHeaders
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchWithTimeout(
      "https://music.163.com/api/personalized/newsong?limit=15",
      2500,
      neteaseHeaders
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const rawTracks: NeteaseTrack[] = [];

  if (Array.isArray(chartRes?.result?.tracks)) {
    rawTracks.push(...(chartRes.result.tracks as NeteaseTrack[]).slice(0, 25));
  }
  if (Array.isArray(newsongRes?.result)) {
    for (const item of newsongRes.result as Array<{ song?: NeteaseTrack }>) {
      if (item?.song?.id) rawTracks.push(item.song);
    }
  }

  // Prefer recent tracks (sorted by album publishTime descending, keeping free/playable tracks first)
  const seen163 = new Set<number>();
  const uniqueTracks = rawTracks
    .filter((t) => {
      if (!t?.id || !t?.name || seen163.has(t.id)) return false;
      seen163.add(t.id);
      return true;
    })
    .sort((a, b) => {
      // Fee 0 or 8 are generally full-playable on NetEase web; fee 1 is VIP-only
      const aVip = a.fee === 1 ? 1 : 0;
      const bVip = b.fee === 1 ? 1 : 0;
      if (aVip !== bVip) return aVip - bVip;
      return (b.album?.publishTime ?? 0) - (a.album?.publishTime ?? 0);
    });

  for (const t of uniqueTracks.slice(0, 9)) {
    const artist =
      t.artists
        ?.map((a) => a.name)
        .filter(Boolean)
        .slice(0, 2)
        .join(" / ") || "未知音乐人";
    const albumName = t.album?.name?.trim();
    const isAlbumFocus =
      Boolean(t.album?.size && t.album.size >= 4 && albumName && albumName !== t.name);
    const releaseType: MusicReleaseItem["releaseType"] = /\bep\b/i.test(
      `${t.name} ${albumName ?? ""}`
    )
      ? "EP"
      : isAlbumFocus
        ? "新专辑"
        : "新单曲";

    const pubMs = t.album?.publishTime;
    const releaseDate =
      pubMs && pubMs > 946684800000
        ? new Date(pubMs).toISOString().slice(0, 10)
        : todayDate;

    const coverUrl = t.album?.picUrl
      ? `${t.album.picUrl.replace(/^http:\/\//, "https://")}?param=300y300`
      : undefined;

    const durationSec = t.duration ? Math.round(t.duration / 1000) : undefined;

    collected.push({
      id: `music-163-${t.id}`,
      neteaseId: String(t.id),
      title: `《${t.name}》`,
      artist,
      albumName: albumName || undefined,
      releaseType,
      summary: `${artist} 发行的${releaseType}，收录于专辑《${albumName || t.name}》（${releaseDate}），支持播放完整版。`,
      genre: "网易云新歌",
      coverUrl,
      durationSec,
      releaseDate,
      source: "网易云新歌榜",
      url: `https://music.163.com/#/song?id=${t.id}`,
      isLive: true,
    });
  }

  if (collected.length >= 3) {
    return {
      items: collected.slice(0, 9),
      sourceStatus: "live",
      fetchedFrom: "网易云音乐新歌榜（支持完整播放 / YouTube 备选）",
    };
  }

  // Secondary: Apple Music RSS if NetEase was unreachable
  const [cnAlbumsRes, hkSongsRes] = await Promise.all([
    fetchWithTimeout(
      "https://rss.marketingtools.apple.com/api/v2/cn/music/most-played/25/albums.json",
      2200
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchWithTimeout(
      "https://rss.marketingtools.apple.com/api/v2/hk/music/most-played/25/songs.json",
      2200
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const parseAppleList = (
    payload: unknown,
    defaultType: "新专辑" | "新单曲",
    sourceLabel: string
  ) => {
    const results = (
      payload as { feed?: { results?: Array<Record<string, unknown>> } }
    )?.feed?.results;
    if (!Array.isArray(results)) return;
    const pool = results.filter((x) =>
      String(x.releaseDate ?? "").startsWith(year)
    );
    const list = (pool.length > 0 ? pool : results).slice(0, 5);
    for (const item of list) {
      const name = String(item.name ?? "").trim();
      const artist = String(item.artistName ?? "未知音乐人").trim();
      if (!name) continue;
      collected.push({
        id: `music-am-${item.id ?? name}`,
        title: `《${name}》`,
        artist,
        releaseType: /\bep\b/i.test(name) ? "EP" : defaultType,
        summary: `${artist} 发行的${defaultType}《${name}》，点击可通过 YouTube 播放完整版。`,
        genre: "新歌新碟",
        coverUrl:
          typeof item.artworkUrl100 === "string"
            ? item.artworkUrl100.replace("100x100bb", "300x300bb")
            : undefined,
        releaseDate: String(item.releaseDate ?? todayDate),
        source: sourceLabel,
        url: String(item.url ?? "https://music.apple.com/cn/browse"),
        isLive: true,
      });
    }
  };

  parseAppleList(cnAlbumsRes, "新专辑", "Apple Music");
  parseAppleList(hkSongsRes, "新单曲", "Apple Music");

  if (collected.length >= 3) {
    return {
      items: dedupeByTitle(collected).slice(0, 9),
      sourceStatus: "live",
      fetchedFrom: "新歌新碟榜（支持 YouTube 完整播放）",
    };
  }

  return {
    items: getFallbackMusicReleases(todayDate),
    sourceStatus: "fallback",
    fetchedFrom: "网易云新歌精选源",
  };
}

// 5. 影视资讯（严格限定当月新上映电影、电视剧、动漫，排除往月与历史老片，按评分前5）
const MOBILE_SAFARI_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

interface DoubanSubject {
  id: string;
  title: string;
  rate: string;
  url: string;
  cover?: string;
  is_new?: boolean;
  directors?: string[];
  episodes_info?: string;
  pubdate?: string[];
  genres?: string[];
  summary?: string;
  releaseMonthMatched?: boolean;
  needsDateVerify?: boolean;
}

function isPubdateInTargetMonth(
  pubdates: string[] | string | undefined,
  year: string,
  monthSlug: string,
  todayDate: string
): boolean {
  if (!pubdates) return false;
  const list = Array.isArray(pubdates) ? pubdates : [pubdates];
  const monthNum = Number.parseInt(monthSlug.split("-")[1] || "0", 10);
  if (!monthNum) return false;

  const fullMonthRe = new RegExp(`(${year})[-/.]0?${monthNum}(?:[-/.](\\d{1,2}))?`);
  const shortMonthRe = new RegExp(`^0?${monthNum}\\.(\\d{1,2})\\b`);

  for (const raw of list) {
    const s = String(raw || "").trim();
    if (!s) continue;
    const full = s.match(fullMonthRe);
    if (full) {
      const day = full[2] ? full[2].padStart(2, "0") : "01";
      const ymd = `${monthSlug}-${day}`;
      if (!todayDate || ymd <= todayDate) {
        return true;
      }
      continue;
    }
    const short = s.match(shortMonthRe);
    if (short) {
      const day = short[1].padStart(2, "0");
      const ymd = `${monthSlug}-${day}`;
      if (!todayDate || ymd <= todayDate) {
        return true;
      }
    }
  }
  return false;
}

async function fetchDoubanRexxarCollection(
  collectionSlug: string,
  year: string,
  monthSlug: string,
  todayDate: string
): Promise<DoubanSubject[]> {
  try {
    const res = await fetchWithTimeout(
      `https://m.douban.com/rexxar/api/v2/subject_collection/${collectionSlug}/items?start=0&count=24`,
      1600,
      {
        "User-Agent": MOBILE_SAFARI_UA,
        Referer: "https://m.douban.com/",
      }
    );
    if (!res.ok) return [];
    const json = (await res.json()) as {
      subject_collection_items?: Array<{
        id?: string;
        title?: string;
        year?: string;
        pubdate?: string | string[];
        release_date?: string;
        card_subtitle?: string;
        url?: string;
        cover?: { url?: string };
        rating?: { value?: number };
        directors?: string[];
      }>;
    };
    const out: DoubanSubject[] = [];
    for (const item of json.subject_collection_items ?? []) {
      const rateVal = item?.rating?.value ?? 0;
      const itemYear = String(item?.year || item?.card_subtitle || "");
      if (!item?.id || !item?.title || rateVal <= 0) continue;
      if (itemYear && !itemYear.includes(year)) continue;

      const rawPub = item.pubdate ?? item.release_date;
      const hasExplicitMonthDate = Boolean(
        rawPub &&
          (Array.isArray(rawPub) ? rawPub.length > 0 : String(rawPub).trim().length > 0)
      );

      if (hasExplicitMonthDate) {
        if (!isPubdateInTargetMonth(rawPub, year, monthSlug, todayDate)) {
          continue;
        }
      }

      out.push({
        id: String(item.id),
        title: item.title,
        rate: rateVal.toFixed(1),
        url: item.url || `https://movie.douban.com/subject/${item.id}/`,
        cover: item.cover?.url,
        is_new: true,
        pubdate: Array.isArray(rawPub) ? rawPub : rawPub ? [String(rawPub)] : undefined,
        releaseMonthMatched: hasExplicitMonthDate,
        needsDateVerify: !hasExplicitMonthDate,
        directors: Array.isArray(item.directors)
          ? item.directors
          : item.card_subtitle
            ? [item.card_subtitle.split("/").slice(0, 2).join(" / ").trim()]
            : undefined,
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function verifyDoubanSubjectReleaseMonth(
  doubanType: "movie" | "tv",
  subject: DoubanSubject,
  year: string,
  monthSlug: string,
  todayDate: string
): Promise<DoubanSubject | null> {
  if (subject.releaseMonthMatched && !subject.needsDateVerify) {
    return subject;
  }
  try {
    const res = await fetchWithTimeout(
      `https://m.douban.com/rexxar/api/v2/${doubanType}/${subject.id}`,
      1300,
      {
        "User-Agent": MOBILE_SAFARI_UA,
        Referer: `https://m.douban.com/movie/subject/${subject.id}/`,
      }
    );
    if (!res.ok) return null;
    const j = (await res.json()) as {
      title?: string;
      pubdate?: string[];
      rating?: { value?: number };
      genres?: string[];
      directors?: Array<{ name?: string }>;
      intro?: string;
      pic?: { normal?: string };
      cover_url?: string;
    };
    if (!isPubdateInTargetMonth(j.pubdate, year, monthSlug, todayDate)) {
      return null;
    }
    const rateVal = j.rating?.value ?? Number.parseFloat(subject.rate);
    if (!Number.isFinite(rateVal) || rateVal <= 0) return null;

    return {
      ...subject,
      title: j.title || subject.title,
      rate: rateVal.toFixed(1),
      cover: j.pic?.normal || j.cover_url || subject.cover,
      pubdate: j.pubdate,
      genres: Array.isArray(j.genres) && j.genres.length > 0 ? j.genres : subject.genres,
      directors:
        Array.isArray(j.directors) && j.directors.length > 0
          ? j.directors.map((d) => d.name ?? "").filter(Boolean).slice(0, 2)
          : subject.directors,
      summary: j.intro ? j.intro.replace(/\s+/g, " ").trim().slice(0, 88) : subject.summary,
      releaseMonthMatched: true,
      needsDateVerify: false,
    };
  } catch {
    return null;
  }
}

async function fetchDoubanCurrentReleases(
  type: "movie" | "tv",
  searchTag: string,
  newSearchTag: string,
  mediaType: MediaSubType,
  year: string,
  monthSlug: string,
  todayDate: string,
  rexxarCollection: string
): Promise<MovieMediaItem[]> {
  const headers = {
    Referer: "https://movie.douban.com/",
    Accept: "application/json, text/plain, */*",
  };

  const timeUrl = `https://movie.douban.com/j/search_subjects?type=${type}&tag=${encodeURIComponent(searchTag)}&sort=time&page_limit=20&page_start=0`;
  const yearNewUrl = `https://movie.douban.com/j/new_search_subjects?sort=R&range=1,10&tags=${encodeURIComponent(newSearchTag)}&start=0&year_range=${year},${year}`;

  const [timeRes, yearNewRes, rexxarSubjects] = await Promise.all([
    fetchWithTimeout(timeUrl, 1100, headers)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchWithTimeout(yearNewUrl, 1100, headers)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchDoubanRexxarCollection(rexxarCollection, year, monthSlug, todayDate),
  ]);

  const timeSubjects: DoubanSubject[] = Array.isArray(timeRes?.subjects)
    ? timeRes.subjects.map((s: DoubanSubject) => ({ ...s, needsDateVerify: true }))
    : [];
  const yearNewSubjects: DoubanSubject[] = Array.isArray(yearNewRes?.data)
    ? yearNewRes.data.map((s: DoubanSubject) => ({ ...s, needsDateVerify: true }))
    : [];

  // Fast path: if Rexxar already returned >= 5 strictly verified current-month items (e.g., movie_showing), skip detail round-trips
  const alreadyVerified = rexxarSubjects.filter((s) => s.releaseMonthMatched);
  let strictCurrentMonth: DoubanSubject[];
  if (alreadyVerified.length >= 5) {
    strictCurrentMonth = alreadyVerified;
  } else {
    const candidatePool = [
      ...alreadyVerified,
      ...yearNewSubjects.slice(0, 10),
      ...rexxarSubjects.filter((s) => s.needsDateVerify).slice(0, 6),
      ...timeSubjects.filter((s) => s.is_new === true).slice(0, 4),
    ];

    const seenIds = new Set<string>();
    const deduped: DoubanSubject[] = [];
    for (const s of candidatePool) {
      if (!s?.id || seenIds.has(String(s.id))) continue;
      const numericRate = Number.parseFloat(s.rate);
      if (!Number.isFinite(numericRate) || numericRate <= 0) continue;
      seenIds.add(String(s.id));
      deduped.push(s);
    }

    // Strictly verify exact release month (`YYYY-MM`) on every unverified candidate — bounded to 8 for speed
    const verifiedList = await Promise.all(
      deduped
        .slice(0, 8)
        .map((s) => verifyDoubanSubjectReleaseMonth(type, s, year, monthSlug, todayDate))
    );

    strictCurrentMonth = verifiedList.filter(
      (s): s is DoubanSubject => s !== null
    );
  }

  const top5 = strictCurrentMonth
    .sort((a, b) => Number.parseFloat(b.rate) - Number.parseFloat(a.rate))
    .slice(0, 5);

  return top5.map((s, idx) => {
    const score = Number.parseFloat(s.rate);
    const pubLabel = s.pubdate?.[0] || monthSlug;
    return {
      id: `douban-${mediaType}-${s.id}`,
      rank: idx + 1,
      title: s.title,
      mediaType,
      doubanScore: Number(score.toFixed(1)),
      releaseMonth: monthSlug,
      genres: s.genres && s.genres.length > 0 ? s.genres.slice(0, 3) : [mediaType, `${monthSlug}新映`],
      directorOrStudio:
        Array.isArray(s.directors) && s.directors.length > 0
          ? s.directors.slice(0, 2).join(" / ")
          : `${monthSlug} 新映`,
      summary: s.summary
        ? `${pubLabel} 上映 · ${s.summary}`
        : `${pubLabel} 新上映${mediaType}，豆瓣实时评分 ${score.toFixed(1)} 分（仅统计当月新上映作品）。`,
      posterUrl: s.cover,
      url: s.url || `https://movie.douban.com/subject/${s.id}/`,
      isLive: true,
    };
  });
}

async function fetchBangumiCurrentMonthAnime(
  monthSlug: string,
  todayDate: string
): Promise<MovieMediaItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2200);
  try {
    const start = `${monthSlug}-01`;
    const end = todayDate && todayDate.startsWith(monthSlug) ? todayDate : `${monthSlug}-31`;
    const res = await fetch("https://api.bgm.tv/v0/search/subjects?limit=25", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "daily-news-pulse/1.0 (https://github.com/daixiting119-design/daily-news)",
      },
      body: JSON.stringify({
        sort: "heat",
        filter: {
          type: [2],
          air_date: [`>=${start}`, `<=${end}`],
        },
      }),
    });
    if (!res.ok) return [];
    const json = (await res.json()) as {
      data?: Array<{
        id?: number;
        name?: string;
        name_cn?: string;
        date?: string;
        summary?: string;
        rating?: { score?: number; total?: number };
        images?: { large?: string; common?: string };
        meta_tags?: string[];
      }>;
    };
    const items: MovieMediaItem[] = [];
    for (const s of json.data ?? []) {
      const title = (s.name_cn || s.name || "").trim();
      const score = s.rating?.score ?? 0;
      const dateStr = String(s.date || "");
      const summary = (s.summary || "").replace(/\s+/g, " ").trim();
      if (!s.id || !title || score <= 0) continue;
      if (!dateStr.startsWith(monthSlug) || dateStr > end) continue;
      if (/^(沙盒|test)$/i.test(title) || /沙盒|尝试bgm功能/i.test(summary)) continue;

      items.push({
        id: `bgm-anime-${s.id}`,
        rank: 0,
        title,
        mediaType: "动漫",
        doubanScore: Number(score.toFixed(1)),
        releaseMonth: monthSlug,
        genres: (s.meta_tags ?? []).filter(Boolean).slice(0, 3).length > 0
          ? (s.meta_tags ?? []).filter(Boolean).slice(0, 3)
          : ["动画", `${monthSlug}新番`],
        directorOrStudio: `${dateStr} 首播`,
        summary: summary
          ? `${dateStr} 开播 · ${summary.slice(0, 82)}${summary.length > 82 ? "…" : ""}`
          : `${dateStr} 当月开播新番（Bangumi 实时评分 ${score.toFixed(1)}）。`,
        posterUrl: s.images?.large || s.images?.common,
        url: `https://bgm.tv/subject/${s.id}`,
        isLive: true,
      });
    }
    return items.sort((a, b) => b.doubanScore - a.doubanScore).slice(0, 5);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchMoviesDoubanTop5(
  year: string,
  monthSlug: string,
  todayDate = ""
): Promise<{
  allTop5: MovieMediaItem[];
  byType: {
    电影: MovieMediaItem[];
    电视剧: MovieMediaItem[];
    动漫: MovieMediaItem[];
  };
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  const [liveMovies, liveTv, liveDoubanAnime, liveBgmAnime] = await Promise.all([
    fetchDoubanCurrentReleases("movie", "最新", "电影", "电影", year, monthSlug, todayDate, "movie_showing"),
    fetchDoubanCurrentReleases("tv", "热门", "电视剧", "电视剧", year, monthSlug, todayDate, "tv_hot"),
    fetchDoubanCurrentReleases("tv", "日本动画", "动画", "动漫", year, monthSlug, todayDate, "tv_animation"),
    fetchBangumiCurrentMonthAnime(monthSlug, todayDate),
  ]);

  const liveAnime = dedupeByTitle([...liveDoubanAnime, ...liveBgmAnime])
    .sort((a, b) => b.doubanScore - a.doubanScore)
    .slice(0, 5);

  const fallback = getFallbackMoviesByType(monthSlug);

  const moviesTop5 = (liveMovies.length >= 3 ? liveMovies : fallback["电影"]).slice(0, 5);
  const tvTop5 = (liveTv.length >= 3 ? liveTv : fallback["电视剧"]).slice(0, 5);
  const animeTop5 = (liveAnime.length >= 3 ? liveAnime : fallback["动漫"]).slice(0, 5);

  const hasLive =
    liveMovies.length >= 3 || liveTv.length >= 3 || liveAnime.length >= 3;

  const merged = dedupeByTitle([...moviesTop5, ...tvTop5, ...animeTop5])
    .sort((a, b) => b.doubanScore - a.doubanScore)
    .slice(0, 5)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  return {
    allTop5: merged,
    byType: {
      电影: moviesTop5.map((x, i) => ({ ...x, rank: i + 1 })),
      电视剧: tvTop5.map((x, i) => ({ ...x, rank: i + 1 })),
      动漫: animeTop5.map((x, i) => ({ ...x, rank: i + 1 })),
    },
    sourceStatus: hasLive ? "live" : "fallback",
    fetchedFrom: hasLive
      ? `豆瓣 & Bangumi ${monthSlug} 当月新上映榜`
      : `豆瓣 ${monthSlug} 当月新上映精选榜`,
  };
}
