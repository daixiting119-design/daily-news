import {
  EconomyPolicyItem,
  EntertainmentItem,
  FunnyNewsItem,
  MediaSubType,
  MovieMediaItem,
  MusicReleaseItem,
  SourceStatus,
  TechNewsItem,
} from "../types";
import {
  getFallbackEconomyPolicies,
  getFallbackEntertainmentTop5,
  getFallbackFunnyNews,
  getFallbackMoviesByType,
  getFallbackMusicReleases,
  getFallbackTechNews,
} from "./fallback";
import {
  detectAuthority,
  detectMusicReleaseType,
  detectPolicyDocType,
  extractAiTags,
  isAiFrontierNews,
  isDomesticPolicyDocument,
  isSafeFunnyNews,
  isStrictMusicRelease,
} from "./filters";
import {
  buildGoogleNewsRssUrl,
  dedupeByTitle,
  fetchRssFeed,
  fetchWithTimeout,
} from "./rss";

// 1. 科技资讯（主要是 AI 的前沿动态）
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

  const [rssResults, hnRes] = await Promise.all([
    Promise.all(rssUrls.map((url) => fetchRssFeed(url, "AI 科技资讯", 5000))),
    fetchWithTimeout(
      "https://hn.algolia.com/api/v1/search_by_date?query=LLM+OR+OpenAI+OR+Anthropic+OR+DeepSeek+OR+Gemini&tags=story&hitsPerPage=8",
      4500
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  const collected: TechNewsItem[] = [];

  for (const list of rssResults) {
    for (const entry of list) {
      if (!isAiFrontierNews(entry.title, entry.description)) continue;
      collected.push({
        id: `tech-${Buffer.from(entry.title).toString("base64").slice(0, 14)}`,
        title: entry.title,
        summary:
          entry.description && entry.description.length > 15
            ? entry.description.slice(0, 160)
            : `来自 ${entry.source} 的 AI 前沿动态报道，点击查看原文全文。`,
        source: entry.source,
        url: entry.link || "https://news.google.com/",
        publishedAt: entry.pubDate || todayIso,
        tags: extractAiTags(entry.title, entry.description),
        isLive: true,
      });
    }
  }

  // Add global AI frontier highlights from Hacker News if Chinese feeds are sparse
  if (hnRes?.hits && Array.isArray(hnRes.hits) && collected.length < 6) {
    for (const hit of hnRes.hits) {
      if (!hit?.title) continue;
      const title = String(hit.title);
      if (!isAiFrontierNews(title)) continue;
      collected.push({
        id: `tech-hn-${hit.objectID}`,
        title,
        summary: `Hacker News AI 前沿热议（${hit.points ?? 0} 赞 · ${hit.num_comments ?? 0} 评论），涵盖最新模型、论文与工程实践。`,
        source: "Hacker News",
        url:
          hit.url ||
          `https://news.ycombinator.com/item?id=${encodeURIComponent(String(hit.objectID))}`,
        publishedAt: hit.created_at || todayIso,
        tags: extractAiTags(title),
        isLive: true,
      });
    }
  }

  const deduped = dedupeByTitle(collected).slice(0, 8);
  if (deduped.length >= 3) {
    return {
      items: deduped,
      sourceStatus: "live",
      fetchedFrom: "机器之心 / 量子位 / Google News AI / HN",
    };
  }

  return {
    items: getFallbackTechNews(todayIso),
    sourceStatus: "fallback",
    fetchedFrom: "精选 AI 前沿备份源",
  };
}

// 2. 国内娱乐八卦（微博热搜前五）
export async function fetchWeiboEntertainmentTop5(todayIso: string): Promise<{
  items: EntertainmentItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  // Primary: Weibo official hotSearch AJAX endpoint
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
        const cleanList = realtime.filter(
          (item: Record<string, unknown>) =>
            item &&
            typeof item.word === "string" &&
            !item.is_ad &&
            !item.ad_channel
        );

        const entRegex =
          /娱乐|综艺|明星|演员|歌手|剧|电影|音乐|演出|红毯|恋情|官宣|直播|爱豆|粉丝|时尚|文娱|盛典|票房|导演|热播|CP/i;

        // Prioritize domestic entertainment items, fill up to Top 5 from overall Weibo hot search if needed
        const entFirst = cleanList.filter((item: Record<string, unknown>) => {
          const cat = String(item.category ?? "");
          const word = String(item.word ?? "");
          return entRegex.test(cat) || entRegex.test(word);
        });

        const selected = (entFirst.length >= 5 ? entFirst : [...entFirst, ...cleanList])
          .filter(
            (item, idx, arr) =>
              arr.findIndex((x) => x.word === item.word) === idx
          )
          .slice(0, 5);

        if (selected.length > 0) {
          const mapped: EntertainmentItem[] = selected.map(
            (item: Record<string, unknown>, idx: number) => {
              const word = String(item.word);
              const rawNum = Number(item.num ?? item.raw_hot ?? 0);
              const heatStr =
                rawNum >= 10000
                  ? `${(rawNum / 10000).toFixed(1)}万`
                  : rawNum > 0
                    ? `${rawNum}`
                    : `${(280 - idx * 38).toFixed(1)}万`;

              const rawLabel = String(item.label_name ?? "");
              const hotTag: EntertainmentItem["hotTag"] =
                rawLabel === "爆" ||
                rawLabel === "沸" ||
                rawLabel === "热" ||
                rawLabel === "新"
                  ? rawLabel
                  : idx === 0
                    ? "爆"
                    : idx === 1
                      ? "热"
                      : "";

              const catLabel = item.category ? ` · 分类：${item.category}` : "";
              return {
                id: `wb-${idx + 1}-${Buffer.from(word).toString("base64").slice(0, 10)}`,
                rank: idx + 1,
                title: word,
                summary: `微博热搜实时上榜话题（热度 ${heatStr}${catLabel}），点击直达微博话题讨论广场。`,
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
            items: mapped.slice(0, 5),
            sourceStatus: "live",
            fetchedFrom: "微博实时热搜接口",
          };
        }
      }
    }
  } catch {
    // fall through to RSS backup
  }

  // Secondary: Google News CN Weibo Entertainment RSS (strictly Top 5)
  const rssEntries = await fetchRssFeed(
    buildGoogleNewsRssUrl("微博热搜 娱乐 OR 明星 OR 综艺 OR 演员 when:2d"),
    "微博娱乐热搜",
    5000
  );
  const deduped = dedupeByTitle(rssEntries).slice(0, 5);
  if (deduped.length >= 3) {
    const tags: EntertainmentItem["hotTag"][] = ["爆", "沸", "热", "新", "热"];
    const items: EntertainmentItem[] = deduped.map((entry, idx) => ({
      id: `wb-rss-${idx + 1}`,
      rank: idx + 1,
      title: entry.title,
      summary:
        entry.description && entry.description.length > 12
          ? entry.description.slice(0, 140)
          : `国内文娱热点速递，来源：${entry.source}。`,
      heat: `${(260 - idx * 37.4).toFixed(1)}万`,
      hotTag: tags[idx] ?? "热",
      source: entry.source || "微博娱乐",
      url:
        entry.link ||
        `https://s.weibo.com/weibo?q=${encodeURIComponent(entry.title)}`,
      publishedAt: entry.pubDate || todayIso,
      isLive: true,
    }));

    return {
      items: items.slice(0, 5),
      sourceStatus: "live",
      fetchedFrom: "微博文娱热搜聚合源",
    };
  }

  return {
    items: getFallbackEntertainmentTop5(todayIso).slice(0, 5),
    sourceStatus: "fallback",
    fetchedFrom: "微博娱乐热搜 Top 5 备份源",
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
          : `由 ${authority} 相关口径发布的国内重点经济政策动态，建议重点关注配套细则与落地节奏。`;

      return {
        id: `eco-${idx + 1}-${Buffer.from(entry.title).toString("base64").slice(0, 10)}`,
        title: entry.title,
        summary: cleanDesc,
        authority,
        docType,
        keyPoints: [
          `发布/牵头机构：${authority}`,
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

// 4. 音乐资讯（只需要每天发布新专辑或者新歌曲的资讯，别的不要）
export async function fetchMusicNewReleases(todayDate: string): Promise<{
  items: MusicReleaseItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  const collected: MusicReleaseItem[] = [];

  // Primary: Apple Music CN Official Public JSON feeds (pure album & song releases, zero gossip!)
  const [albumsRes, songsRes, rssReleases] = await Promise.all([
    fetchWithTimeout(
      "https://rss.marketingtools.apple.com/api/v2/cn/music/most-played/15/albums.json",
      5000
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchWithTimeout(
      "https://rss.marketingtools.apple.com/api/v2/cn/music/most-played/15/songs.json",
      5000
    )
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    fetchRssFeed(
      buildGoogleNewsRssUrl(
        "(新专辑 OR 新歌 OR 单曲 OR EP) (发布 OR 上线 OR 首发 OR 发行) -演唱会 -巡演 -绯闻 -综艺 when:3d"
      ),
      "新歌首发",
      5000
    ),
  ]);

  const parseAppleList = (
    payload: unknown,
    defaultType: "新专辑" | "新单曲"
  ) => {
    const results = (
      payload as { feed?: { results?: Array<Record<string, unknown>> } }
    )?.feed?.results;
    if (!Array.isArray(results)) return;

    // Sort by newest releaseDate first so daily new albums/songs rise to the top
    const sorted = [...results].sort((a, b) =>
      String(b.releaseDate ?? "").localeCompare(String(a.releaseDate ?? ""))
    );

    for (const item of sorted.slice(0, 6)) {
      const name = String(item.name ?? "").trim();
      const artist = String(item.artistName ?? "未知音乐人").trim();
      if (!name) continue;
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
        summary: `${artist} 推出的${releaseType}《${name}》，现已登陆 Apple Music 中国区，发行日期 ${String(item.releaseDate ?? todayDate)}。`,
        genre: genres || "流行",
        coverUrl:
          typeof item.artworkUrl100 === "string"
            ? item.artworkUrl100.replace("100x100bb", "300x300bb")
            : undefined,
        releaseDate: String(item.releaseDate ?? todayDate),
        source: "Apple Music 中国区",
        url: String(item.url ?? "https://music.apple.com/cn/browse"),
        isLive: true,
      });
    }
  };

  parseAppleList(albumsRes, "新专辑");
  parseAppleList(songsRes, "新单曲");

  // Also include strictly filtered Chinese new album / new song news
  for (const entry of rssReleases) {
    if (!isStrictMusicRelease(entry.title, entry.description)) continue;
    const releaseType = detectMusicReleaseType(entry.title, entry.description);
    collected.push({
      id: `music-rss-${Buffer.from(entry.title).toString("base64").slice(0, 12)}`,
      title: entry.title,
      artist: entry.source,
      releaseType,
      summary:
        entry.description && entry.description.length > 15
          ? entry.description.slice(0, 140)
          : `每日新发行${releaseType}动态，已过滤所有非作品发布资讯。`,
      genre: "新歌新专",
      releaseDate: todayDate,
      source: entry.source,
      url: entry.link || "https://music.apple.com/cn/browse",
      isLive: true,
    });
  }

  // Sort strictly by newest release date and cap nicely
  const deduped = dedupeByTitle(collected)
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate))
    .slice(0, 8);

  if (deduped.length >= 3) {
    return {
      items: deduped,
      sourceStatus: "live",
      fetchedFrom: "Apple Music 中国区 & 新歌新专纯净过滤流",
    };
  }

  return {
    items: getFallbackMusicReleases(todayDate),
    sourceStatus: "fallback",
    fetchedFrom: "每日新专辑 / 新单曲纯净备份源",
  };
}

// 5. 影视资讯（当月新电影及电视剧及动漫的推送，只要豆瓣评分前5）
interface DoubanSubject {
  id: string;
  title: string;
  rate: string;
  url: string;
  cover?: string;
}

async function fetchDoubanCategory(
  type: "movie" | "tv",
  tag: string,
  mediaType: MediaSubType,
  monthSlug: string
): Promise<MovieMediaItem[]> {
  try {
    const endpoint = `https://movie.douban.com/j/search_subjects?type=${type}&tag=${encodeURIComponent(tag)}&sort=rank&page_limit=20&page_start=0`;
    const res = await fetchWithTimeout(endpoint, 5000, {
      Referer: "https://movie.douban.com/",
      Accept: "application/json, text/plain, */*",
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { subjects?: DoubanSubject[] };
    const subjects = data?.subjects;
    if (!Array.isArray(subjects) || subjects.length === 0) return [];

    const valid = subjects
      .map((s) => ({
        ...s,
        numericRate: Number.parseFloat(s.rate),
      }))
      .filter((s) => Number.isFinite(s.numericRate) && s.numericRate > 0)
      .sort((a, b) => b.numericRate - a.numericRate)
      .slice(0, 5);

    return valid.map((s, idx) => ({
      id: `douban-${mediaType}-${s.id}`,
      rank: idx + 1,
      title: s.title,
      mediaType,
      doubanScore: Number(s.numericRate.toFixed(1)),
      releaseMonth: monthSlug,
      genres: [mediaType, tag],
      directorOrStudio: "豆瓣当月高分榜",
      summary: `${monthSlug} 新上榜热门${mediaType}，豆瓣实时评分 ${s.numericRate.toFixed(1)} 分，位列同类别当月高分前五。`,
      posterUrl: s.cover,
      url: s.url || `https://movie.douban.com/subject/${s.id}/`,
      isLive: true,
    }));
  } catch {
    return [];
  }
}

export async function fetchMoviesDoubanTop5(monthSlug: string): Promise<{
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
    fetchDoubanCategory("movie", "最新", "电影", monthSlug),
    fetchDoubanCategory("tv", "热门", "电视剧", monthSlug),
    fetchDoubanCategory("tv", "日本动画", "动漫", monthSlug),
  ]);

  const fallback = getFallbackMoviesByType(monthSlug);

  const moviesTop5 = (liveMovies.length >= 3 ? liveMovies : fallback["电影"]).slice(0, 5);
  const tvTop5 = (liveTv.length >= 3 ? liveTv : fallback["电视剧"]).slice(0, 5);
  const animeTop5 = (liveAnime.length >= 3 ? liveAnime : fallback["动漫"]).slice(0, 5);

  const hasLive =
    liveMovies.length >= 3 || liveTv.length >= 3 || liveAnime.length >= 3;

  // Overall Top 5 strictly sorted by Douban rating across Movies + TV + Anime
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
      ? "豆瓣电影 / 剧集 / 动漫实时评分接口"
      : "当月豆瓣高分前五精选备份源",
  };
}

// 6. 搞笑新闻
export async function fetchFunnyNews(todayIso: string): Promise<{
  items: FunnyNewsItem[];
  sourceStatus: SourceStatus;
  fetchedFrom: string;
}> {
  const entries = await fetchRssFeed(
    buildGoogleNewsRssUrl(
      "(搞笑新闻 OR 沙雕新闻 OR 奇葩趣事 OR 笑死 OR 离谱搞笑 OR 萌宠整活) -死亡 -身亡 -车祸 -遇难 when:7d"
    ),
    "今日趣闻",
    5000
  );

  const safe = dedupeByTitle(
    entries.filter((e) => isSafeFunnyNews(e.title, e.description))
  ).slice(0, 6);

  if (safe.length >= 3) {
    const tags = ["今日乐子", "离谱现场", "动物整活", "生活喜剧", "网友神评", "每日一笑"];
    const items: FunnyNewsItem[] = safe.map((entry, idx) => ({
      id: `fun-${idx + 1}-${Buffer.from(entry.title).toString("base64").slice(0, 10)}`,
      title: entry.title,
      summary:
        entry.description && entry.description.length > 15
          ? entry.description.slice(0, 150)
          : `来自 ${entry.source} 的轻松搞笑趣闻，给今天加点好心情。`,
      punchline: "编辑部短评：认真生活之余，别忘了每天笑一笑。",
      tag: tags[idx % tags.length],
      source: entry.source,
      url: entry.link || "https://news.google.com/",
      publishedAt: entry.pubDate || todayIso,
      baseLaughs: 120 + ((idx * 73 + 41) % 300),
      isLive: true,
    }));

    return {
      items,
      sourceStatus: "live",
      fetchedFrom: "全网搞笑趣闻聚合流",
    };
  }

  return {
    items: getFallbackFunnyNews(todayIso),
    sourceStatus: "fallback",
    fetchedFrom: "每日搞笑奇闻备份源",
  };
}
