import {
  BookHotItem,
  EconomyPolicyItem,
  MediaSubType,
  MovieMediaItem,
  MusicReleaseItem,
  SourceStatus,
  SteamGameItem,
  TechNewsItem,
  WeiboHotItem,
} from "../types";
import { buildPlainTechCommentariesBatch } from "./commentary";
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
import { hasChinese, translateBatchToChinese } from "./translate";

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

// 6. 每月热门图书（严格同步豆瓣官方「每月热门图书榜」book_hot_monthly）
interface DoubanBookRawItem {
  id?: string;
  title?: string;
  card_subtitle?: string;
  info?: string;
  author?: string[];
  press?: string[];
  pubdate?: string[];
  year?: string;
  rating?: { value?: number; count?: number };
  cover?: { url?: string };
  cover_url?: string;
  pic?: { large?: string; normal?: string };
  description?: string;
  recommended_reason?: string;
  is_new?: boolean;
  trend_up?: boolean;
  trend_down?: boolean;
}

function parseBookMeta(raw: DoubanBookRawItem): {
  author: string;
  publisher: string;
  pubDate: string;
} {
  let author = Array.isArray(raw.author) && raw.author.length > 0 ? raw.author.join(" / ") : "";
  let publisher = Array.isArray(raw.press) && raw.press.length > 0 ? raw.press[0] : "";
  let pubDate = Array.isArray(raw.pubdate) && raw.pubdate.length > 0 ? raw.pubdate[0] : "";

  if ((!author || !publisher || !pubDate) && raw.info) {
    const parts = raw.info.split("/").map((p) => p.trim()).filter(Boolean);
    if (!author && parts[0]) author = parts[0];
    if (!publisher && parts[1]) publisher = parts[1];
    if (!pubDate && parts[2]) pubDate = parts[2];
  }
  if ((!author || !publisher || !pubDate) && raw.card_subtitle) {
    const parts = raw.card_subtitle.split("/").map((p) => p.trim()).filter(Boolean);
    if (!author && parts[0]) author = parts[0];
    if (!pubDate && parts[1]) pubDate = parts[1];
    if (!publisher && parts[2]) publisher = parts[2];
  }

  return {
    author: author || "豆瓣热门作者",
    publisher: publisher || "出版社",
    pubDate: pubDate || raw.year || "",
  };
}

async function fetchDoubanBookIntro(
  bookId: string
): Promise<{ intro?: string; tags?: string[]; ratingValue?: number; ratingCount?: number } | null> {
  try {
    const res = await fetchWithTimeout(
      `https://m.douban.com/rexxar/api/v2/book/${bookId}`,
      2000,
      {
        "User-Agent": MOBILE_SAFARI_UA,
        Referer: `https://m.douban.com/book/subject/${bookId}/`,
      }
    );
    if (!res.ok) return null;
    const j = (await res.json()) as {
      intro?: string;
      rating?: { value?: number; count?: number };
      tags?: Array<{ name?: string } | string>;
    };
    const intro = (j.intro || "").replace(/\s+/g, " ").trim();
    const tags = (j.tags ?? [])
      .map((t) => (typeof t === "string" ? t : t?.name || ""))
      .filter(Boolean)
      .slice(0, 3);
    return {
      intro: intro || undefined,
      tags,
      ratingValue: j.rating?.value,
      ratingCount: j.rating?.count,
    };
  } catch {
    return null;
  }
}

function parseDoubanBookChartHtml(html: string): DoubanBookRawItem[] {
  const out: DoubanBookRawItem[] = [];
  const seen = new Set<string>();
  const liMatches = html.match(/<li class="media clearfix">[\s\S]*?<\/li>/g) ?? [];
  for (const li of liMatches) {
    const idMatch = li.match(/book\.douban\.com\/subject\/(\d+)\//);
    const titleMatch = li.match(/class="fleft"[^>]*>([\s\S]*?)<\/a>/);
    if (!idMatch?.[1] || !titleMatch?.[1]) continue;
    const id = idMatch[1];
    if (seen.has(id)) continue;
    seen.add(id);
    const title = stripHtml(titleMatch[1]).trim();
    const rawCover = li.match(/<img[^>]+src="([^"]+)"/i)?.[1] || "";
    const cover = rawCover.replace(/\/view\/subject\/s\/public\//, "/view/subject/l/public/");
    const infoMatch = li.match(/<p class="subject-abstract[^"]*">([\s\S]*?)<\/p>/i);
    const abstractText = infoMatch?.[1] ? stripHtml(infoMatch[1]).trim() : "";
    const absParts = abstractText.split("/").map((p) => p.trim()).filter(Boolean);
    const author = absParts[0] ? [absParts[0]] : undefined;
    const pubdate = absParts[1] ? [absParts[1]] : undefined;
    const press = absParts[2] ? [absParts[2]] : undefined;

    const ratingBlock = li.match(/subject-rating[\s\S]*?<\/p>/i)?.[0] || li;
    const rateMatch = ratingBlock.match(
      /<span[^>]*class="[^"]*font-small[^"]*"[^>]*>\s*([\d.]+)\s*<\/span>/i
    );
    const countMatch = ratingBlock.match(/\((\d+)人评价\)/);
    const score = rateMatch?.[1] ? Number.parseFloat(rateMatch[1]) : 0;
    const count = countMatch?.[1] ? Number.parseInt(countMatch[1], 10) : 0;
    const trendUp = /class="trend\s+up"/i.test(li);
    const trendDown = /class="trend\s+down"/i.test(li);
    const isNew = /class="trend\s+new"/i.test(li);

    out.push({
      id,
      title,
      author,
      pubdate,
      press,
      card_subtitle: abstractText,
      rating: { value: Number.isFinite(score) ? score : 0, count },
      cover_url: cover,
      trend_up: trendUp,
      trend_down: trendDown,
      is_new: isNew,
    });
    if (out.length >= 10) break;
  }
  return out;
}

export async function fetchMonthlyHotBooks(monthSlug: string): Promise<{
  items: BookHotItem[];
  chartUpdatedAt?: string;
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  try {
    let rawItems: DoubanBookRawItem[] = [];
    let chartUpdatedAt = "";

    // Run official monthly collection, home modules, and web chart IN PARALLEL (single round-trip, 3.8s cap)
    const [colRes, modRes, chartRes] = await Promise.all([
      fetchWithTimeout(
        "https://m.douban.com/rexxar/api/v2/subject_collection/book_hot_monthly/items?start=0&count=10",
        3800,
        {
          "User-Agent": MOBILE_SAFARI_UA,
          Referer: "https://m.douban.com/book/",
        }
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetchWithTimeout(
        "https://m.douban.com/rexxar/api/v2/book/modules?for_mobile=1",
        3800,
        {
          "User-Agent": MOBILE_SAFARI_UA,
          Referer: "https://m.douban.com/book/",
        }
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetchWithTimeout("https://book.douban.com/chart", 3800, {
        Referer: "https://book.douban.com/",
      })
        .then((r) => (r.ok ? r.text() : ""))
        .catch(() => ""),
    ]);

    if (colRes && Array.isArray(colRes.subject_collection_items)) {
      rawItems = colRes.subject_collection_items as DoubanBookRawItem[];
      chartUpdatedAt = colRes.subject_collection?.updated_at || "";
    }

    if (rawItems.length < 5 && modRes && Array.isArray(modRes.modules)) {
      const selected = (
        modRes.modules as Array<{
          module_name?: string;
          data?: {
            selected_collections?: Array<{
              id?: string;
              updated_at?: string;
              items?: DoubanBookRawItem[];
            }>;
          };
        }>
      ).find((m) => m.module_name === "book_selected_collections");
      const monthly = selected?.data?.selected_collections?.find(
        (c) => c.id === "book_hot_monthly"
      );
      if (monthly?.items && monthly.items.length >= 3) {
        rawItems = monthly.items;
        chartUpdatedAt = monthly.updated_at || chartUpdatedAt;
      }
    }

    if (rawItems.length < 5 && chartRes) {
      const parsedChart = parseDoubanBookChartHtml(chartRes);
      if (parsedChart.length >= 3) {
        rawItems = parsedChart;
      }
    }

    const topRaw = rawItems.filter((x) => x?.id && x?.title).slice(0, 10);

    if (topRaw.length >= 3) {
      // Enrich top 6 books in parallel with authentic Douban intro & tags (2s cap)
      const detailList = await Promise.all(
        topRaw.map((item, idx) =>
          idx < 6 && item.id ? fetchDoubanBookIntro(String(item.id)) : Promise.resolve(null)
        )
      );

      const items: BookHotItem[] = topRaw.map((raw, idx) => {
        const id = String(raw.id);
        const meta = parseBookMeta(raw);
        const detail = detailList[idx];
        const rawScore = raw.rating?.value || detail?.ratingValue || 0;
        const score = Number(rawScore.toFixed(1));
        const ratingCount = raw.rating?.count || detail?.ratingCount || 0;
        const trend: BookHotItem["trend"] = raw.is_new
          ? "new"
          : raw.trend_up
            ? "up"
            : raw.trend_down
              ? "down"
              : "flat";
        const baseIntro =
          detail?.intro ||
          raw.recommended_reason?.trim() ||
          raw.description?.trim() ||
          "";
        const summary = baseIntro
          ? `${baseIntro.slice(0, 88)}${baseIntro.length > 88 ? "…" : ""}`
          : `${monthSlug} 豆瓣每月热门图书榜第 ${idx + 1} 位，由 ${meta.author} 著、${meta.publisher}出版（${ratingCount > 0 ? `${ratingCount.toLocaleString()} 人评价` : "当月热议"}）。`;

        return {
          id: `book-${id}`,
          rank: idx + 1,
          title: String(raw.title).trim(),
          author: meta.author,
          publisher: meta.publisher,
          pubDate: meta.pubDate,
          doubanScore: score,
          ratingCount,
          trend,
          monthLabel: monthSlug,
          tags:
            detail?.tags && detail.tags.length > 0
              ? detail.tags
              : [trend === "new" ? "当月新上榜" : `${monthSlug}热门`],
          summary,
          coverUrl: raw.cover?.url || raw.cover_url || raw.pic?.large || raw.pic?.normal,
          url: `https://book.douban.com/subject/${id}/`,
          isLive: true,
        };
      });

      return {
        items,
        chartUpdatedAt: chartUpdatedAt || undefined,
        sourceStatus: "live",
        fetchedFrom: `豆瓣 ${monthSlug} 每月热门图书榜（实时）`,
      };
    }
  } catch {
    // fall through to curated current-month fallback
  }

  return {
    items: getFallbackHotBooks(monthSlug),
    sourceStatus: "fallback",
    fetchedFrom: `豆瓣 ${monthSlug} 每月热门图书精选榜`,
  };
}

// 7. 热门游戏（严格同步 Steam 当月发售热门游戏：explore/new + IStoreBrowseService 官方接口）
interface SteamStoreBrowseItem {
  appid?: number;
  type?: number;
  visible?: boolean;
  name?: string;
  is_free?: boolean;
  content_descriptorids?: number[];
  release?: {
    steam_release_date?: number;
    is_coming_soon?: boolean;
  };
  reviews?: {
    summary_filtered?: {
      review_count?: number;
      percent_positive?: number;
      review_score_label?: string;
    };
  };
  basic_info?: {
    short_description?: string;
    developers?: Array<{ name?: string }>;
    publishers?: Array<{ name?: string }>;
  };
  assets?: {
    asset_url_format?: string;
    header?: string;
    main_capsule?: string;
  };
  best_purchase_option?: {
    formatted_final_price?: string;
    formatted_original_price?: string;
    discount_pct?: number;
  };
}

function formatSteamReleaseDateYmd(unixSeconds?: number): string {
  if (!unixSeconds || !Number.isFinite(unixSeconds)) return "";
  try {
    // Convert to China timezone (UTC+8) so release month aligns cleanly with user's calendar
    const d = new Date((unixSeconds + 8 * 3600) * 1000);
    return d.toISOString().slice(0, 10);
  } catch {
    return "";
  }
}

function buildSteamCoverUrl(item: SteamStoreBrowseItem): string {
  const appId = item.appid ?? 0;
  const fmt = item.assets?.asset_url_format;
  const file = item.assets?.header || item.assets?.main_capsule;
  if (fmt && file) {
    return `https://shared.fastly.steamstatic.com/store_item_assets/${fmt.replace("${FILENAME}", file)}`;
  }
  return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;
}

export async function fetchMonthlySteamGames(
  monthSlug: string,
  todayDate = ""
): Promise<{
  items: SteamGameItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  try {
    // 1) Discover trending current-month game appids in parallel from Steam Explore New + Popular Query
    const popQueryInput = JSON.stringify({
      query: {
        start: 0,
        count: 30,
        sort: 12,
        filters: {
          released_only: true,
          type_filters: { include_games: true },
        },
      },
      context: { language: "schinese", country_code: "CN", steam_realm: 1 },
      data_request: {
        include_basic_info: true,
        include_reviews: true,
        include_release: true,
        include_assets: true,
      },
    });

    const [exploreHtml, popQueryJson] = await Promise.all([
      fetchWithTimeout("https://store.steampowered.com/explore/new/?l=schinese&cc=cn", 2400, {
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      })
        .then((r) => (r.ok ? r.text() : ""))
        .catch(() => ""),
      fetchWithTimeout(
        `https://api.steampowered.com/IStoreQueryService/Query/v1/?input_json=${encodeURIComponent(popQueryInput)}`,
        2400
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
    ]);

    const exploreIds = Array.from(
      new Set(
        [...exploreHtml.matchAll(/data-ds-appid="(\d+)"/g)]
          .map((m) => Number.parseInt(m[1], 10))
          .filter((n) => Number.isFinite(n) && n > 0)
      )
    ).slice(0, 32);

    const hydratedById = new Map<number, SteamStoreBrowseItem>();

    // Collect any current-month games already returned by Popular Query
    const popItems: SteamStoreBrowseItem[] = Array.isArray(popQueryJson?.response?.store_items)
      ? popQueryJson.response.store_items
      : [];
    for (const it of popItems) {
      if (it?.appid) hydratedById.set(it.appid, it);
    }

    // Batch-hydrate all Explore New appids in ONE single Steam Store Browse API call
    const missingIds = exploreIds.filter((id) => !hydratedById.has(id));
    if (missingIds.length > 0) {
      const browseInput = JSON.stringify({
        ids: missingIds.map((appid) => ({ appid })),
        context: { language: "schinese", country_code: "CN", steam_realm: 1 },
        data_request: {
          include_basic_info: true,
          include_reviews: true,
          include_release: true,
          include_assets: true,
        },
      });
      const browseJson = await fetchWithTimeout(
        `https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?input_json=${encodeURIComponent(browseInput)}`,
        2600
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

      const browseItems: SteamStoreBrowseItem[] = Array.isArray(browseJson?.response?.store_items)
        ? browseJson.response.store_items
        : [];
      for (const it of browseItems) {
        if (it?.appid) hydratedById.set(it.appid, it);
      }
    }

    // Strictly filter to released games in current month (`YYYY-MM`), excluding adult-only NSFW titles
    const maxDate = todayDate && todayDate.startsWith(monthSlug) ? todayDate : `${monthSlug}-31`;
    const candidates: Array<{ item: SteamStoreBrowseItem; releaseDate: string; score: number }> = [];

    for (const item of hydratedById.values()) {
      if (!item.appid || !item.name || item.visible === false) continue;
      if (typeof item.type === "number" && item.type !== 0) continue; // 0 = game
      if (item.release?.is_coming_soon) continue;
      const descriptors = item.content_descriptorids ?? [];
      if (descriptors.includes(3) || descriptors.includes(4)) continue; // Exclude explicit adult-only content

      const releaseDate = formatSteamReleaseDateYmd(item.release?.steam_release_date);
      if (!releaseDate.startsWith(monthSlug) || releaseDate > maxDate) continue;

      const revCount = item.reviews?.summary_filtered?.review_count ?? 0;
      const posPct = item.reviews?.summary_filtered?.percent_positive ?? 0;
      // Popularity score emphasizes real player review volume weighted by positive sentiment
      const score = revCount * (0.6 + (posPct / 100) * 0.6);
      candidates.push({ item, releaseDate, score });
    }

    // Prefer games with actual player reviews first
    const reviewed = candidates.filter(
      (c) => (c.item.reviews?.summary_filtered?.review_count ?? 0) >= 20
    );
    const ranked = (reviewed.length >= 4 ? reviewed : candidates)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    if (ranked.length >= 3) {
      const rawDescs = ranked.map((c) =>
        (c.item.basic_info?.short_description || "").replace(/\s+/g, " ").trim().slice(0, 140)
      );
      const needsTransIndices = rawDescs
        .map((d, i) => ({ d, i }))
        .filter((x) => x.d.length >= 12 && !hasChinese(x.d));

      const translatedMap = new Map<number, string>();
      if (needsTransIndices.length > 0) {
        const cnList = await translateBatchToChinese(needsTransIndices.map((x) => x.d));
        needsTransIndices.forEach((x, pos) => {
          if (cnList[pos]) translatedMap.set(x.i, cnList[pos]);
        });
      }

      const items: SteamGameItem[] = ranked.map(({ item, releaseDate }, idx) => {
        const appId = item.appid!;
        const rev = item.reviews?.summary_filtered;
        const reviewCount = rev?.review_count ?? 0;
        const positivePercent = rev?.percent_positive ?? 0;
        const reviewLabel =
          rev?.review_score_label && reviewCount > 0
            ? rev.review_score_label
            : reviewCount > 0
              ? `${positivePercent}% 好评`
              : "当月新游";

        const opt = item.best_purchase_option;
        const priceText = item.is_free
          ? "免费游玩"
          : opt?.formatted_final_price || "查看 Steam";
        const discountPercent =
          opt?.discount_pct && opt.discount_pct > 0 ? opt.discount_pct : undefined;
        const originalPriceText =
          discountPercent && opt?.formatted_original_price
            ? opt.formatted_original_price
            : undefined;

        const developer =
          item.basic_info?.developers?.map((d) => d.name?.trim()).filter(Boolean).slice(0, 2).join(" / ") ||
          item.basic_info?.publishers?.[0]?.name?.trim() ||
          "Steam 开发者";

        const rawDesc = rawDescs[idx];
        const finalDesc = translatedMap.get(idx) || rawDesc;
        const summary = finalDesc
          ? `${finalDesc.slice(0, 90)}${finalDesc.length > 90 ? "…" : ""}`
          : `${releaseDate} 发售的 Steam 当月热门新游，当前收获 ${reviewCount.toLocaleString()} 篇玩家评测（${reviewLabel}）。`;

        return {
          id: `steam-${appId}`,
          appId,
          rank: idx + 1,
          title: item.name!.trim(),
          developer,
          releaseDate,
          releaseMonth: monthSlug,
          reviewLabel,
          positivePercent,
          reviewCount,
          priceText,
          originalPriceText,
          discountPercent,
          summary,
          coverUrl: buildSteamCoverUrl(item),
          url: `https://store.steampowered.com/app/${appId}/`,
          isLive: true,
        };
      });

      return {
        items,
        sourceStatus: "live",
        fetchedFrom: `Steam ${monthSlug} 当月热门新游榜（实时）`,
      };
    }
  } catch {
    // fall through
  }

  return {
    items: getFallbackSteamGames(monthSlug),
    sourceStatus: "fallback",
    fetchedFrom: `Steam ${monthSlug} 当月热门游戏精选榜`,
  };
}
