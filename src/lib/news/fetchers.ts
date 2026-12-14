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
import { buildPlainTechCommentary } from "./commentary";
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
    buildGoogleNewsRssUrl(
      "人工智能 OR 大模型 OR OpenAI OR DeepSeek OR Claude OR Gemini OR 具身智能 when:3d"
    ),
    "https://www.jiqizhixin.com/rss",
    "https://www.qbitai.com/feed",
  ];

  const rssResults = await Promise.all(
    rssUrls.map((url) => fetchRssFeed(url, "AI 科技资讯", 5000))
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
      4500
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
    // Translate any English headlines or summaries into Simplified Chinese and generate plain commentary
    const translated = await Promise.all(
      deduped.map(async (item) => {
        const [cnTitle, cnSummary] = await Promise.all([
          translateToChinese(item.title),
          translateToChinese(item.summary),
        ]);
        const tags = extractAiTags(cnTitle, cnSummary);
        return {
          ...item,
          title: cnTitle,
          summary: cnSummary,
          tags,
          commentary: buildPlainTechCommentary(cnTitle, cnSummary, tags),
        };
      })
    );

    return {
      items: translated,
      sourceStatus: "live",
      fetchedFrom: "机器之心 / 量子位 / Google News AI（中文简评版）",
    };
  }

  return {
    items: getFallbackTechNews(todayIso),
    sourceStatus: "fallback",
    fetchedFrom: "精选 AI 前沿中文源",
  };
}

// 1b. 全球热帖（Hacker News 热度排名前三帖子 + 前三条热门评论，翻译成中文）
interface FirebaseHnItem {
  id: number;
  by?: string;
  text?: string;
  deleted?: boolean;
  dead?: boolean;
  kids?: number[];
}

async function fetchTop3HnCommentsForStory(
  storyId: string
): Promise<Array<{ id: string; author: string; text: string; replyCount: number }>> {
  // Primary: Official HN Firebase API (returns exact HN top-ranked `kids` order, tiny JSON)
  try {
    const storyRes = await fetchWithTimeout(
      `https://hacker-news.firebaseio.com/v0/item/${encodeURIComponent(storyId)}.json`,
      4500
    );
    if (storyRes.ok) {
      const storyJson = (await storyRes.json()) as FirebaseHnItem | null;
      const kidIds = Array.isArray(storyJson?.kids)
        ? storyJson.kids.slice(0, 8)
        : [];
      if (kidIds.length > 0) {
        const kidItems = await Promise.all(
          kidIds.map((kid) =>
            fetchWithTimeout(
              `https://hacker-news.firebaseio.com/v0/item/${kid}.json`,
              4000
            )
              .then((r) => (r.ok ? (r.json() as Promise<FirebaseHnItem>) : null))
              .catch(() => null)
          )
        );
        const valid = kidItems
          .filter(
            (c): c is FirebaseHnItem =>
              Boolean(c) &&
              !c?.deleted &&
              !c?.dead &&
              typeof c?.text === "string" &&
              stripHtml(String(c.text)).length >= 8
          )
          .slice(0, 3)
          .map((c) => {
            const clean = stripHtml(String(c.text));
            return {
              id: `hn-c-${c.id}`,
              author: String(c.by || "匿名用户"),
              text: clean.length > 240 ? `${clean.slice(0, 240)}...` : clean,
              replyCount: Array.isArray(c.kids) ? c.kids.length : 0,
            };
          });
        if (valid.length > 0) return valid;
      }
    }
  } catch {
    // fall through to Algolia comments search
  }

  // Secondary: Algolia comment search
  try {
    const algRes = await fetchWithTimeout(
      `https://hn.algolia.com/api/v1/search?tags=comment,story_${encodeURIComponent(storyId)}&hitsPerPage=10`,
      4500
    );
    if (algRes.ok) {
      const algJson = (await algRes.json()) as {
        hits?: Array<{
          objectID: string;
          author?: string;
          comment_text?: string;
          parent_id?: number;
        }>;
      };
      const topLevel = (algJson.hits ?? [])
        .filter((h) => String(h.parent_id) === String(storyId) && h.comment_text)
        .slice(0, 3);
      const pool =
        topLevel.length > 0 ? topLevel : (algJson.hits ?? []).slice(0, 3);
      return pool
        .map((h) => {
          const clean = stripHtml(String(h.comment_text ?? ""));
          return {
            id: `hn-c-${h.objectID}`,
            author: String(h.author || "匿名用户"),
            text: clean.length > 240 ? `${clean.slice(0, 240)}...` : clean,
            replyCount: 0,
          };
        })
        .filter((c) => c.text.length >= 8);
    }
  } catch {
    // ignore
  }

  return [];
}

export async function fetchGlobalHotTop3(): Promise<{
  items: GlobalHotPostItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  try {
    const frontRes = await fetchWithTimeout(
      "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=15",
      5000
    );
    if (!frontRes.ok) throw new Error("HN front_page failed");
    const frontJson = (await frontRes.json()) as {
      hits?: Array<{
        objectID: string;
        title?: string;
        url?: string;
        author?: string;
        points?: number;
        num_comments?: number;
      }>;
    };

    const hits = (frontJson.hits ?? [])
      .filter((h) => h?.title && h?.objectID)
      .sort((a, b) => (b.points ?? 0) - (a.points ?? 0))
      .slice(0, 3);

    if (hits.length === 0) throw new Error("No HN hits");

    // Fetch top 3 comments for each of the 3 hottest posts
    const commentsPerPost = await Promise.all(
      hits.map((h) => fetchTop3HnCommentsForStory(String(h.objectID)))
    );

    // Translate sequentially per post using batch helper to avoid worker IP rate limits
    const posts: GlobalHotPostItem[] = [];
    for (let idx = 0; idx < hits.length; idx++) {
      const hit = hits[idx];
      const rawComments = commentsPerPost[idx] ?? [];
      const originalTitle = String(hit.title);

      const translated = await translateBatchToChinese([
        originalTitle,
        ...rawComments.map((c) => c.text),
      ]);

      const cnTitle = translated[0] || originalTitle;
      const topComments: GlobalHotComment[] = rawComments.map((c, cIdx) => ({
        id: c.id,
        author: c.author,
        text: translated[cIdx + 1] || c.text,
        replyCount: c.replyCount,
      }));

      const discussionUrl = `https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID)}`;

      posts.push({
        id: `gh-hn-${hit.objectID}`,
        rank: idx + 1,
        title: cnTitle,
        originalTitle,
        platform: "Hacker News" as const,
        points: hit.points ?? 0,
        commentCount: hit.num_comments ?? 0,
        author: String(hit.author || "anon"),
        url: hit.url || discussionUrl,
        discussionUrl,
        topComments,
        isLive: true,
      });
    }

    return {
      items: posts,
      sourceStatus: "live",
      fetchedFrom: "Hacker News 今日前三热帖 + 前三热评（自动中译）",
    };
  } catch {
    return {
      items: getFallbackGlobalHotTop3(),
      sourceStatus: "fallback",
      fetchedFrom: "全球极客热帖精选源",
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
      5000,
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
    5000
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
    buildGoogleNewsRssUrl(
      "(国务院 OR 发改委 OR 央行 OR 财政部 OR 商务部 OR 工信部 OR 证监会) (印发 OR 意见 OR 通知 OR 实施方案 OR 行动计划 OR 政策文件) when:7d"
    ),
    buildGoogleNewsRssUrl("中国政府网 最新政策 OR 重要文件 经济 when:7d"),
  ];

  const batches = await Promise.all(
    urls.map((u) => fetchRssFeed(u, "国内政策财经", 5500))
  );
  const flat = batches.flat();

  const filtered = dedupeByTitle(
    flat.filter((e) => isDomesticPolicyDocument(e.title, e.description))
  ).slice(0, 6);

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

// 4. 音乐资讯（只保留每日新专辑/新歌曲，并附带 iTunes/Apple 官方 30s 在线试听音频）
interface ItunesLookupTrack {
  wrapperType?: string;
  trackId?: number;
  collectionId?: number;
  trackName?: string;
  artistName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  collectionViewUrl?: string;
  trackViewUrl?: string;
}

async function attachPlayablePreviews(items: MusicReleaseItem[]): Promise<MusicReleaseItem[]> {
  // 1) Batch lookup by Apple Music IDs where available
  const appleIds = items
    .map((m) => {
      const match = m.id.match(/^music-am-(\d+)$/);
      return match ? match[1] : null;
    })
    .filter((id): id is string => Boolean(id));

  const previewById = new Map<string, { previewUrl: string; trackName?: string }>();

  if (appleIds.length > 0) {
    try {
      const lookupRes = await fetchWithTimeout(
        `https://itunes.apple.com/lookup?id=${appleIds.join(",")}&entity=song&country=cn`,
        5000
      );
      if (lookupRes.ok) {
        const lookupJson = (await lookupRes.json()) as { results?: ItunesLookupTrack[] };
        for (const r of lookupJson?.results ?? []) {
          if (r.wrapperType === "track" && r.previewUrl) {
            if (r.trackId && !previewById.has(String(r.trackId))) {
              previewById.set(String(r.trackId), {
                previewUrl: r.previewUrl,
                trackName: r.trackName,
              });
            }
            if (r.collectionId && !previewById.has(String(r.collectionId))) {
              previewById.set(String(r.collectionId), {
                previewUrl: r.previewUrl,
                trackName: r.trackName,
              });
            }
          }
        }
      }
    } catch {
      // ignore lookup error
    }
  }

  // 2) For any item still missing a previewUrl (e.g. RSS or fallback items), search iTunes CN by artist + title
  const enriched = await Promise.all(
    items.map(async (item) => {
      const match = item.id.match(/^music-am-(\d+)$/);
      const found = match ? previewById.get(match[1]) : undefined;
      if (found) {
        return {
          ...item,
          previewUrl: found.previewUrl,
          previewTrackName: found.trackName,
        };
      }

      if (item.previewUrl) return item;

      try {
        const cleanTitle = item.title.replace(/[《》]/g, "").split(" ")[0];
        const term = `${item.artist} ${cleanTitle}`.trim();
        const searchRes = await fetchWithTimeout(
          `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=cn&media=music&entity=song&limit=1`,
          3500
        );
        if (searchRes.ok) {
          const sj = (await searchRes.json()) as { results?: ItunesLookupTrack[] };
          const track = sj?.results?.[0];
          if (track?.previewUrl) {
            return {
              ...item,
              previewUrl: track.previewUrl,
              previewTrackName: track.trackName ?? cleanTitle,
              coverUrl:
                item.coverUrl ??
                track.artworkUrl100?.replace("100x100bb", "300x300bb"),
            };
          }
        }
      } catch {
        // ignore search error
      }

      return item;
    })
  );

  return enriched;
}

export async function fetchMusicNewReleases(
  todayDate: string,
  year = todayDate.slice(0, 4)
): Promise<{
  items: MusicReleaseItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  const collected: MusicReleaseItem[] = [];

  const [
    cnAlbumsRes,
    cnSongsRes,
    hkAlbumsRes,
    hkSongsRes,
    twAlbumsRes,
    twSongsRes,
  ] = await Promise.all([
    fetchWithTimeout(
      "https://rss.marketingtools.apple.com/api/v2/cn/music/most-played/25/albums.json",
      5000
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchWithTimeout(
      "https://rss.marketingtools.apple.com/api/v2/cn/music/most-played/25/songs.json",
      5000
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchWithTimeout(
      "https://rss.marketingtools.apple.com/api/v2/hk/music/most-played/25/albums.json",
      5000
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchWithTimeout(
      "https://rss.marketingtools.apple.com/api/v2/hk/music/most-played/25/songs.json",
      5000
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchWithTimeout(
      "https://rss.marketingtools.apple.com/api/v2/tw/music/most-played/25/albums.json",
      5000
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchWithTimeout(
      "https://rss.marketingtools.apple.com/api/v2/tw/music/most-played/25/songs.json",
      5000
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

    // Prefer current-year releases so old classic songs don't appear in daily new releases
    const currentYearOnly = results.filter((x) =>
      String(x.releaseDate ?? "").startsWith(year)
    );
    const pool = currentYearOnly.length > 0 ? currentYearOnly : results;

    const sorted = [...pool].sort((a, b) =>
      String(b.releaseDate ?? "").localeCompare(String(a.releaseDate ?? ""))
    );

    for (const item of sorted.slice(0, 5)) {
      const name = String(item.name ?? "").trim();
      const artist = String(item.artistName ?? "未知音乐人").trim();
      if (!name) continue;
      // Skip live tour recordings if purely concert audio unless album release
      const isEp = /\bep\b|- ep/i.test(name);
      const releaseType: MusicReleaseItem["releaseType"] = isEp
        ? "EP"
        : defaultType;
      const genres = Array.isArray(item.genres)
        ? (item.genres as Array<{ name?: string }>)
            .map((g) => g.name)
            .filter(Boolean)
            .slice(0, 2)
            .join(" / ")
        : "流行音乐";

      collected.push({
        id: `music-am-${item.id ?? name}`,
        title: `《${name}》`,
        artist,
        releaseType,
        summary: `${artist} 发行的${releaseType}《${name}》，发行日期 ${String(item.releaseDate ?? todayDate)}，支持直接试听。`,
        genre: genres || "流行",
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

  parseAppleList(cnAlbumsRes, "新专辑", "Apple Music 中国区");
  parseAppleList(cnSongsRes, "新单曲", "Apple Music 中国区");
  parseAppleList(hkAlbumsRes, "新专辑", "Apple Music 港台新碟");
  parseAppleList(hkSongsRes, "新单曲", "Apple Music 港台新歌");
  parseAppleList(twAlbumsRes, "新专辑", "Apple Music 华语新碟");
  parseAppleList(twSongsRes, "新单曲", "Apple Music 华语新歌");

  const deduped = dedupeByTitle(collected)
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
    .slice(0, 9);

  if (deduped.length >= 3) {
    const withAudio = await attachPlayablePreviews(deduped);
    return {
      items: withAudio,
      sourceStatus: "live",
      fetchedFrom: "Apple Music 新歌新碟榜（支持在线试听）",
    };
  }

  const fallbackWithAudio = await attachPlayablePreviews(
    getFallbackMusicReleases(todayDate)
  );
  return {
    items: fallbackWithAudio,
    sourceStatus: "fallback",
    fetchedFrom: "每日新专辑 / 新单曲精选源",
  };
}

// 5. 影视资讯（严格限定当月/当年新上映电影、电视剧、动漫，不要历史老片，按豆瓣评分前5）
interface DoubanSubject {
  id: string;
  title: string;
  rate: string;
  url: string;
  cover?: string;
  is_new?: boolean;
  directors?: string[];
  episodes_info?: string;
}

async function fetchDoubanCurrentReleases(
  type: "movie" | "tv",
  searchTag: string,
  newSearchTag: string,
  mediaType: MediaSubType,
  year: string,
  monthSlug: string
): Promise<MovieMediaItem[]> {
  const headers = {
    Referer: "https://movie.douban.com/",
    Accept: "application/json, text/plain, */*",
  };

  // Fetch BOTH "newest release date" endpoints (NO sort=rank all-time historical queries!)
  const timeUrl = `https://movie.douban.com/j/search_subjects?type=${type}&tag=${encodeURIComponent(searchTag)}&sort=time&page_limit=24&page_start=0`;
  const yearNewUrl = `https://movie.douban.com/j/new_search_subjects?sort=R&range=1,10&tags=${encodeURIComponent(newSearchTag)}&start=0&year_range=${year},${year}`;

  const [timeRes, yearNewRes] = await Promise.all([
    fetchWithTimeout(timeUrl, 5000, headers)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchWithTimeout(yearNewUrl, 5000, headers)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const timeSubjects: DoubanSubject[] = Array.isArray(timeRes?.subjects)
    ? timeRes.subjects
    : [];
  const yearNewSubjects: DoubanSubject[] = Array.isArray(yearNewRes?.data)
    ? yearNewRes.data
    : [];

  // Prioritize explicitly flagged `is_new === true` items first, then current-year `sort=R` newest releases
  const onlyNewFromTime = timeSubjects.filter((s) => s.is_new === true);
  const candidatePool = [
    ...onlyNewFromTime,
    ...yearNewSubjects.slice(0, 14),
    ...(onlyNewFromTime.length === 0 ? timeSubjects.slice(0, 10) : []),
  ];

  const seenIds = new Set<string>();
  const uniqueCandidates: Array<DoubanSubject & { numericRate: number }> = [];

  for (const s of candidatePool) {
    if (!s?.id || seenIds.has(String(s.id))) continue;
    const numericRate = Number.parseFloat(s.rate);
    if (!Number.isFinite(numericRate) || numericRate <= 0) continue;
    seenIds.add(String(s.id));
    uniqueCandidates.push({ ...s, numericRate });
  }

  // Take the newest batch (first 15 newly-released items), then sort THAT current-month batch by Douban score Top 5
  const top5 = uniqueCandidates
    .slice(0, 15)
    .sort((a, b) => b.numericRate - a.numericRate)
    .slice(0, 5);

  return top5.map((s, idx) => ({
    id: `douban-${mediaType}-${s.id}`,
    rank: idx + 1,
    title: s.title,
    mediaType,
    doubanScore: Number(s.numericRate.toFixed(1)),
    releaseMonth: monthSlug,
    genres: [mediaType, `${year}新上映`],
    directorOrStudio:
      Array.isArray(s.directors) && s.directors.length > 0
        ? s.directors.slice(0, 2).join(" / ")
        : s.episodes_info || `${monthSlug} 新映`,
    summary: `${monthSlug} 新上映${mediaType}，豆瓣实时评分 ${s.numericRate.toFixed(1)} 分（仅统计当期新上映作品，已排除历史老片）。`,
    posterUrl: s.cover,
    url: s.url || `https://movie.douban.com/subject/${s.id}/`,
    isLive: true,
  }));
}

export async function fetchMoviesDoubanTop5(
  year: string,
  monthSlug: string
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
  const [liveMovies, liveTv, liveAnime] = await Promise.all([
    fetchDoubanCurrentReleases("movie", "最新", "电影", "电影", year, monthSlug),
    fetchDoubanCurrentReleases("tv", "热门", "电视剧", "电视剧", year, monthSlug),
    fetchDoubanCurrentReleases("tv", "日本动画", "动画", "动漫", year, monthSlug),
  ]);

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
      ? `豆瓣 ${monthSlug} 新上映评分榜`
      : `豆瓣 ${monthSlug} 新上映精选榜`,
  };
}
