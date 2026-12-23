import { NextRequest, NextResponse } from "next/server";
import { buildGoogleNewsRssUrl, fetchRssFeed } from "@/lib/news/rss";
import {
  hasChinese,
  runWorkersAiNumbered,
  translateBatchToChinese,
} from "@/lib/news/translate";
import { GlobalHotComment, NewsCategoryId } from "@/lib/types";

interface RelatedStory {
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
}

interface ArticleDetailResponse {
  ok: boolean;
  mode: "full_article" | "social_thread" | "topic_digest" | "lyrics" | "summary_fallback";
  paragraphs: string[];
  originalParagraphs?: string[];
  images: string[];
  comments?: GlobalHotComment[];
  externalCard?: { title: string; description: string; url: string };
  relatedStories?: RelatedStory[];
  eventDigest?: string;
  lyrics?: string[];
  sourceTitle?: string;
  debugInfo?: Record<string, unknown>;
}

const CACHE_TTL_MS = 30 * 60 * 1000;
const articleCache = new Map<
  string,
  { expiresAt: number; payload: ArticleDetailResponse }
>();

interface CfArticleCacheApi {
  match: (request: Request | string) => Promise<Response | undefined>;
  put: (request: Request | string, response: Response) => Promise<void>;
}

function getArticleEdgeCache(): CfArticleCacheApi | null {
  try {
    const c = (globalThis as unknown as { caches?: { default?: CfArticleCacheApi } }).caches?.default;
    return c && typeof c.match === "function" && typeof c.put === "function" ? c : null;
  } catch {
    return null;
  }
}

function buildArticleEdgeKeyUrl(cacheKey: string): string {
  return `https://cache.daily-news-pulse.internal/v1/article?k=${encodeURIComponent(cacheKey)}`;
}

function isSafePublicHttpUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      host.startsWith("169.254.") ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith(".local")
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/&hellip;/gi, "...")
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    });
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

const BOILERPLATE_RE =
  /copyright|版权所有|备案号|京ICP|沪ICP|粤ICP|扫码关注|微信扫一扫|责任编辑[:：]?$|上一篇|下一篇|相关阅读|点击查看|返回首页|免责声明|未经授权|违法和不良信息举报|广告热线|联系销售团队|为何选择\s*OpenAI|打开网易新闻|查看更多视频|打开APP阅读|下载客户端/i;

function extractContainerBlock(html: string): string | null {
  const patterns = [
    /<article\b[^>]*>([\s\S]*?)<\/article>/i,
    /<main\b[^>]*>([\s\S]*?)<\/main>/i,
    /<div\b[^>]+(?:id|class)=["'][^"']*(?:js_content|TRS_Editor|pages_content|left_zw|article-content|article_content|post-content|entry-content|news-content|detail-content)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i,
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m && m[1] && m[1].length > 350) return m[1];
  }
  return null;
}

const IGNORE_IMAGE_RE =
  /logo|icon|favicon|avatar|qrcode|qr_|wx_qr|loading|placeholder|spacer|blank|1x1|badge|\.svg(?:[?#]|$)/i;

function normalizeArticleImageUrl(rawSrc: string, baseUrl: string): string | null {
  const decoded = decodeHtmlEntities(rawSrc).trim();
  if (!decoded || decoded.startsWith("data:")) return null;
  try {
    const resolved = new URL(decoded, baseUrl).toString();
    if (!resolved.startsWith("http://") && !resolved.startsWith("https://")) {
      return null;
    }
    if (IGNORE_IMAGE_RE.test(resolved)) return null;
    return resolved;
  } catch {
    return null;
  }
}

function extractArticleFromHtml(
  html: string,
  baseUrl: string,
  knownTitle = ""
): {
  title: string;
  paragraphs: string[];
  images: string[];
} {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : "";

  // Strip scripts, styles, nav, header, footer, aside, form
  const cleanedHtml = html
    .replace(/<(script|style|noscript|svg|nav|header|footer|aside|form)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");

  const containerBlock = extractContainerBlock(cleanedHtml);

  // Extract article body images first (handles lazy-loaded data-original / data-src / src & decodes HTML entities)
  const images: string[] = [];
  const seenImgs = new Set<string>();
  const addImage = (rawSrc?: string) => {
    if (!rawSrc || images.length >= 4) return;
    const norm = normalizeArticleImageUrl(rawSrc, baseUrl);
    if (!norm || seenImgs.has(norm)) return;
    seenImgs.add(norm);
    images.push(norm);
  };

  const imgScope = containerBlock || cleanedHtml;
  for (const m of imgScope.matchAll(/<img\b([^>]+)>/gi)) {
    const attrs = m[1];
    const lazySrc =
      attrs.match(/\bdata-original=["']([^"']+)["']/i)?.[1] ||
      attrs.match(/\bdata-src=["']([^"']+)["']/i)?.[1] ||
      attrs.match(/\bdata-actualsrc=["']([^"']+)["']/i)?.[1] ||
      attrs.match(/\bsrc=["']([^"']+)["']/i)?.[1];
    addImage(lazySrc);
    if (images.length >= 4) break;
  }

  // Fallback to og:image only if body container had fewer than 1 non-logo image
  if (images.length === 0) {
    const ogImg =
      html.match(
        /<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)["']/i
      )?.[1] ||
      html.match(
        /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image["']/i
      )?.[1];
    addImage(ogImg);
  }
  const extractParasFromScope = (scope: string): string[] => {
    const matches = [
      ...scope.matchAll(/<(?:p|h2|h3|blockquote)[^>]*>([\s\S]*?)<\/(?:p|h2|h3|blockquote)>/gi),
    ];
    const seen = new Set<string>();
    const out: string[] = [];
    const normTitle = knownTitle.replace(/\s+/g, "").slice(0, 18);

    for (const m of matches) {
      const text = stripTags(m[1]);
      if (text.length < 18) continue;
      if (BOILERPLATE_RE.test(text)) continue;
      // Skip duplicate page title echo on first few elements
      const normText = text.replace(/\s+/g, "");
      if (normTitle && normText.includes(normTitle) && text.length < knownTitle.length + 28) {
        continue;
      }
      if (seen.has(text)) continue;
      seen.add(text);
      out.push(text);
      if (out.length >= 28) break;
    }
    return out;
  };

  let paragraphs = containerBlock ? extractParasFromScope(containerBlock) : [];
  if (paragraphs.length < 2) {
    const bodyParagraphs = extractParasFromScope(cleanedHtml);
    if (bodyParagraphs.length > paragraphs.length) {
      paragraphs = bodyParagraphs;
    }
  }

  // Fallback to meta description if very sparse
  if (paragraphs.length === 0) {
    const metaDesc =
      html.match(
        /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
      )?.[1] ||
      html.match(
        /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i
      )?.[1];
    if (metaDesc) {
      const cleanDesc = stripTags(metaDesc);
      if (cleanDesc.length >= 16) paragraphs.push(cleanDesc);
    }
  }

  return { title, paragraphs, images };
}

async function resolveGoogleNewsUrl(rawUrl: string): Promise<string | null> {
  const idMatch = rawUrl.match(/news\.google\.com\/(?:rss\/)?articles\/([^/?#]+)/);
  if (!idMatch) return null;
  const articleId = idMatch[1];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const pageUrl = `https://news.google.com/articles/${articleId}`;
    const htmlRes = await fetch(pageUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
    });
    if (!htmlRes.ok) return null;
    const html = await htmlRes.text();
    const sg = html.match(/data-n-a-sg="([^"]+)"/)?.[1];
    const ts = html.match(/data-n-a-ts="([^"]+)"/)?.[1];
    if (!sg || !ts) return null;

    const inner = JSON.stringify([
      "garturlreq",
      [
        ["X", "X", ["X", "X"], null, null, 1, 1, "US:en", null, 1, null, null, null, null, null, 0, 1],
        "X",
        "X",
        1,
        [1, 1, 1],
        1,
        1,
        null,
        0,
        0,
        null,
        0,
      ],
      articleId,
      Number(ts),
      sg,
    ]);
    const freq = JSON.stringify([[["Fbv4je", inner, null, "generic"]]]);
    const batchRes = await fetch(
      "https://news.google.com/_/DotsSplashUi/data/batchexecute",
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
        body: "f.req=" + encodeURIComponent(freq),
      }
    );
    if (!batchRes.ok) return null;
    const text = await batchRes.text();
    const match = text.match(/https?:\/\/[^"\\]+/);
    if (!match) return null;
    const verified = isSafePublicHttpUrl(match[0]);
    return verified ? verified.toString() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchHtmlWithCharset(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      },
    });
    if (!res.ok) return null;

    const ctype = (res.headers.get("content-type") || "").toLowerCase();
    if (ctype && !ctype.includes("html") && !ctype.includes("text") && !ctype.includes("xml")) {
      return null;
    }

    const buf = await res.arrayBuffer();
    // Peek ASCII bytes for GBK/GB2312/GB18030 hint
    const headLatin = new TextDecoder("latin1").decode(buf.slice(0, 2048));
    const isGbk =
      /charset=["']?\s*(gbk|gb2312|gb18030)/i.test(ctype) ||
      /charset=["']?\s*(gbk|gb2312|gb18030)/i.test(headLatin);

    return new TextDecoder(isGbk ? "gb18030" : "utf-8", {
      fatal: false,
    }).decode(buf);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}


async function fetchNeteaseLyrics(neteaseId: string): Promise<string[]> {
  if (!/^\d+$/.test(neteaseId)) return [];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(
      `https://music.163.com/api/song/lyric?id=${neteaseId}&lv=1&kv=1&tv=-1`,
      {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
          Referer: "https://music.163.com/",
        },
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { lrc?: { lyric?: string } };
    const raw = data.lrc?.lyric || "";
    return raw
      .split(/\r?\n/)
      .map((line) => line.replace(/\[[^\]]*\]/g, "").trim())
      .filter((line) => line.length > 0)
      .slice(0, 80);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function inferNewsSourceFromUrl(rawUrl: string): string {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (host.includes("163.com")) return "网易新闻";
    if (host.includes("qq.com")) return "腾讯新闻";
    if (host.includes("sina.")) return "新浪新闻";
    if (host.includes("chinanews.")) return "中新网";
    if (host.includes("thepaper.cn")) return "澎湃新闻";
    if (host.includes("xinhuanet.") || host.includes("news.cn")) return "新华网";
    if (host.includes("people.com.cn")) return "人民网";
    if (host.includes("sohu.com")) return "搜狐新闻";
    if (host.includes("ifeng.com")) return "凤凰网";
    if (host.includes("china.com")) return "中华网";
    if (host.includes("ithome.com")) return "IT之家";
    if (host.includes("qbitai.com")) return "量子位";
    return host.replace(/^www\./, "");
  } catch {
    return "相关报道";
  }
}

function hasTopicOverlap(query: string, candidateText: string): boolean {
  const cleanQ = query.replace(/[^\p{L}\p{N}]/gu, "");
  const cleanC = candidateText.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
  if (cleanQ.length <= 2) return cleanC.includes(cleanQ.toLowerCase());

  const bigrams: string[] = [];
  for (let i = 0; i < cleanQ.length - 1; i++) {
    bigrams.push(cleanQ.slice(i, i + 2).toLowerCase());
  }
  const hits = bigrams.filter((bg) => cleanC.includes(bg)).length;
  return hits >= Math.max(2, Math.ceil(bigrams.length * 0.28));
}

async function fetchBingNewsCards(
  cleanQ: string,
  debug?: Record<string, unknown>
): Promise<RelatedStory[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3800);
  try {
    const url = `https://www.bing.com/news/search?q=${encodeURIComponent(cleanQ)}&setlang=zh-hans`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "zh-CN,zh;q=0.9",
      },
    });
    if (!res.ok) {
      if (debug) debug.bingStatus = res.status;
      return [];
    }
    const html = await res.text();
    const stories: RelatedStory[] = [];
    const seen = new Set<string>();

    // Match Bing news card blocks (title link + snippet)
    const cardRe =
      /<a[^>]+(?:class="title"[^>]+href="([^"]+)"|href="([^"]+)"[^>]+class="title")[^>]*>([\s\S]*?)<\/a>[\s\S]{0,700}?<div[^>]+class="snippet"[^>]*>([\s\S]*?)<\/div>/gi;

    let rawCardMatches = 0;
    for (const m of html.matchAll(cardRe)) {
      rawCardMatches++;
      const rawUrl = decodeHtmlEntities(m[1] || m[2] || "").trim();
      if (!rawUrl.startsWith("http") || seen.has(rawUrl)) continue;
      seen.add(rawUrl);
      const cardTitle = stripTags(m[3] || "");
      const snippet = stripTags(m[4] || "");
      if (!cardTitle) continue;
      if (!hasTopicOverlap(cleanQ, `${cardTitle} ${snippet}`)) continue;
      stories.push({
        title: cardTitle,
        summary: snippet,
        source: inferNewsSourceFromUrl(rawUrl),
        url: rawUrl,
        publishedAt: new Date().toISOString(),
      });
      if (stories.length >= 5) break;
    }

    if (debug) {
      debug.bingStatus = res.status;
      debug.bingUrl = res.url;
      debug.bingLen = html.length;
      debug.bingRawCards = rawCardMatches;
      debug.bingKept = stories.length;
    }

    return stories;
  } catch (e) {
    if (debug) debug.bingErr = e instanceof Error ? e.message : String(e);
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRelatedStories(
  query: string,
  debug?: Record<string, unknown>
): Promise<RelatedStory[]> {
  const cleanQ = query
    .replace(/[《》【】#"]/g, " ")
    .replace(/[的了着]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 48);
  if (!cleanQ) return [];

  // Primary: Bing News HTML search (returns direct publisher URLs & avoids Google RSS rate limits on CF Workers)
  const bingStories = await fetchBingNewsCards(cleanQ, debug);
  if (bingStories.length > 0) return bingStories;

  // Fallback: Google News RSS search
  const rssUrl = buildGoogleNewsRssUrl(`${cleanQ} when:7d`);
  const items = await fetchRssFeed(rssUrl, "相关报道", 3800);
  if (debug) debug.gnewsCount = items.length;
  return items.slice(0, 5).map((r) => {
    const cleanDesc = stripTags(r.description || "");
    const titlePrefix = r.title.replace(/\s+/g, "").slice(0, 14);
    const descIsHeadlineEcho =
      titlePrefix.length >= 6 &&
      cleanDesc.replace(/\s+/g, "").startsWith(titlePrefix) &&
      cleanDesc.length <= r.title.length + 32;
    return {
      title: r.title,
      summary: descIsHeadlineEcho ? "" : cleanDesc,
      source: r.source,
      url: r.link,
      publishedAt: r.pubDate,
    };
  });
}

async function fetchHackerNewsItemDetail(
  hnUrl: string,
  extractReadableFromUrl: (u: string) => Promise<{
    title: string;
    paragraphs: string[];
    images: string[];
  } | null>
): Promise<ArticleDetailResponse | null> {
  const m = hnUrl.match(/news\.ycombinator\.com\/item\?id=(\d+)/);
  if (!m) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(
      `https://hn.algolia.com/api/v1/items/${m[1]}`,
      { signal: controller.signal }
    );
    if (!res.ok) return null;

    interface HnNode {
      id?: number;
      author?: string;
      text?: string;
      url?: string;
      title?: string;
      children?: HnNode[];
    }
    const item = (await res.json()) as HnNode;
    const rawComments = (item.children ?? [])
      .filter((c) => c?.text && stripTags(c.text).length >= 12)
      .slice(0, 8)
      .map((c) => ({
        id: `hn-c-${c.id ?? Math.random()}`,
        author: c.author || "HN用户",
        orig: stripTags(c.text!).slice(0, 320),
        replyCount: c.children?.length ?? 0,
      }));

    const postSelfText = item.text ? stripTags(item.text) : "";
    const externalExtract = item.url ? await extractReadableFromUrl(item.url) : null;

    const baseParas = externalExtract?.paragraphs.length
      ? externalExtract.paragraphs
      : postSelfText
        ? [postSelfText]
        : [];

    const englishParas = baseParas.slice(0, 10);
    const needTranslateParas = englishParas.length > 0 && !hasChinese(englishParas.slice(0, 3).join(" "));
    const toTranslate = [
      ...(needTranslateParas ? englishParas : []),
      ...rawComments.map((c) => c.orig),
    ];

    const translated = toTranslate.length > 0 ? await translateBatchToChinese(toTranslate) : [];
    const offset = needTranslateParas ? englishParas.length : 0;

    const finalParas = needTranslateParas
      ? englishParas.map((orig, i) => translated[i] || orig)
      : baseParas;

    const comments: GlobalHotComment[] = rawComments.map((c, i) => ({
      id: c.id,
      author: c.author,
      text: translated[offset + i] || c.orig,
      originalText: c.orig,
      replyCount: c.replyCount,
    }));

    return {
      ok: true,
      mode: finalParas.length > 0 ? "full_article" : "social_thread",
      paragraphs: finalParas,
      originalParagraphs: needTranslateParas ? englishParas : undefined,
      images: externalExtract?.images ?? [],
      comments,
      sourceTitle: externalExtract?.title || item.title,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = (searchParams.get("c") || "tech") as NewsCategoryId;
  const url = (searchParams.get("url") || "").trim();
  const title = (searchParams.get("title") || "").trim();
  const summary = (searchParams.get("summary") || "").trim();
  const neteaseId = (searchParams.get("neteaseId") || "").trim();

  const wantDebug = searchParams.get("debug") === "1";
  const debugInfo: Record<string, unknown> | undefined = wantDebug ? {} : undefined;

  const cacheKey = `v6|${category}|${neteaseId}|${url}|${title.slice(0, 40)}`;
  const cached = !wantDebug ? articleCache.get(cacheKey) : undefined;
  if (cached && Date.now() < cached.expiresAt) {
    return NextResponse.json(cached.payload, {
      headers: {
        "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
        "X-Cache": "HIT-MEMORY",
      },
    });
  }

  const edgeCache = !wantDebug ? getArticleEdgeCache() : null;
  if (edgeCache) {
    try {
      const hit = await edgeCache.match(buildArticleEdgeKeyUrl(cacheKey));
      if (hit && hit.ok) {
        const edgePayload = (await hit.json()) as ArticleDetailResponse;
        articleCache.set(cacheKey, {
          expiresAt: Date.now() + CACHE_TTL_MS,
          payload: edgePayload,
        });
        return NextResponse.json(edgePayload, {
          headers: {
            "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
            "X-Cache": "HIT-EDGE",
          },
        });
      }
    } catch {
      // ignore edge cache read error
    }
  }

  let payload: ArticleDetailResponse = {
    ok: true,
    mode: "summary_fallback",
    paragraphs: summary ? [summary] : [],
    images: [],
  };

  // Shared helper to unwrap Google News URLs and extract clean body paragraphs
  const extractReadableFromUrl = async (rawTargetUrl: string) => {
    const safeTarget = isSafePublicHttpUrl(rawTargetUrl);
    if (!safeTarget) return null;
    if (safeTarget.hostname.includes("youtube.com") || safeTarget.hostname === "youtu.be") {
      return null;
    }
    const isGNews =
      safeTarget.hostname === "news.google.com" &&
      safeTarget.pathname.includes("/articles/");
    const targetUrl = isGNews
      ? await resolveGoogleNewsUrl(safeTarget.toString())
      : safeTarget.toString();
    if (debugInfo) debugInfo.resolvedTargetUrl = targetUrl;
    if (!targetUrl) return null;
    const html = await fetchHtmlWithCharset(targetUrl);
    if (debugInfo) debugInfo.targetHtmlLen = html?.length ?? 0;
    if (!html) return null;
    const extracted = extractArticleFromHtml(html, targetUrl, title);
    return extracted.paragraphs.length >= 2 ? extracted : null;
  };

  const extractFirstAccessibleRelated = async (stories: RelatedStory[]) => {
    const results = await Promise.all(
      stories.slice(0, 2).map((rel) => extractReadableFromUrl(rel.url).catch(() => null))
    );
    return results.find(Boolean) ?? null;
  };

  // 1. Music lyrics
  if (category === "music" && neteaseId) {
    const lyrics = await fetchNeteaseLyrics(neteaseId);
    payload = {
      ok: true,
      mode: "lyrics",
      paragraphs: summary ? [summary] : [],
      images: [],
      lyrics,
    };
  }
  // 1b. Douban Monthly Hot Book full detail via mobile Rexxar API (with related book coverage fallback)
  else if (category === "books") {
    const bookId = url.match(/book\.douban\.com\/subject\/(\d+)/)?.[1];
    let resolvedBook = false;
    if (bookId) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3800);
        const res = await fetch(
          `https://m.douban.com/rexxar/api/v2/book/${bookId}`,
          {
            signal: controller.signal,
            headers: {
              "User-Agent":
                "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
              Referer: `https://m.douban.com/book/subject/${bookId}/`,
            },
          }
        ).finally(() => clearTimeout(timer));
        if (res.ok) {
          const b = (await res.json()) as {
            title?: string;
            intro?: string;
            author?: string[];
            translator?: string[];
            press?: string[];
            pubdate?: string[];
            pages?: string[];
            price?: string[];
            isbn?: string;
            pic?: { large?: string; normal?: string };
            cover_url?: string;
          };
          const metaLine = [
            b.author?.length ? `作者：${b.author.join(" / ")}` : "",
            b.translator?.length ? `译者：${b.translator.join(" / ")}` : "",
            b.press?.length ? `出版社：${b.press.join(" / ")}` : "",
            b.pubdate?.length ? `出版时间：${b.pubdate[0]}` : "",
            b.pages?.length ? `页数：${b.pages[0]}` : "",
            b.price?.length ? `定价：${b.price[0]}` : "",
            b.isbn ? `ISBN：${b.isbn}` : "",
          ]
            .filter(Boolean)
            .join(" · ");
          const introParas = (b.intro || "")
            .split(/\r?\n+/)
            .map((p) => p.trim())
            .filter((p) => p.length >= 6);
          const paragraphs = [
            ...(metaLine ? [metaLine] : []),
            ...(introParas.length > 0 ? introParas : summary ? [summary] : []),
          ];
          const cover = b.pic?.large || b.cover_url || b.pic?.normal;
          if (paragraphs.length > 0) {
            payload = {
              ok: true,
              mode: "full_article",
              paragraphs,
              images: cover ? [cover] : [],
              sourceTitle: b.title || title || undefined,
            };
            resolvedBook = true;
          }
        }
      } catch {
        // fall through to related stories
      }
    }
    if (!resolvedBook && title) {
      const related = await fetchRelatedStories(`${title} 豆瓣 书评`, debugInfo);
      const extracted =
        related.length > 0 ? await extractFirstAccessibleRelated(related) : null;
      payload = {
        ok: true,
        mode: extracted ? "full_article" : "topic_digest",
        paragraphs:
          extracted?.paragraphs && extracted.paragraphs.length > 0
            ? extracted.paragraphs
            : summary
              ? [summary]
              : related.map((r) => r.summary).filter(Boolean).slice(0, 3),
        images: extracted?.images ?? [],
        relatedStories: related,
      };
    }
  }
  // 1c. Steam Game full detail via official Steam Store appdetails API
  else if (category === "games" && url.includes("store.steampowered.com/app/")) {
    const appId = url.match(/\/app\/(\d+)/)?.[1];
    if (appId) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3000);
        const res = await fetch(
          `https://store.steampowered.com/api/appdetails?appids=${appId}&l=schinese&cc=cn`,
          {
            signal: controller.signal,
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
              "Accept-Language": "zh-CN,zh;q=0.9",
            },
          }
        ).finally(() => clearTimeout(timer));
        if (res.ok) {
          const json = (await res.json()) as Record<
            string,
            {
              success?: boolean;
              data?: {
                name?: string;
                short_description?: string;
                about_the_game?: string;
                developers?: string[];
                publishers?: string[];
                genres?: Array<{ description?: string }>;
                release_date?: { date?: string };
                price_overview?: { final_formatted?: string; discount_percent?: number };
                is_free?: boolean;
                header_image?: string;
                screenshots?: Array<{ path_full?: string; path_thumbnail?: string }>;
              };
            }
          >;
          const g = json?.[appId]?.data;
          if (g) {
            const metaLine = [
              g.developers?.length ? `开发商：${g.developers.join(" / ")}` : "",
              g.publishers?.length ? `发行商：${g.publishers.join(" / ")}` : "",
              g.release_date?.date ? `发售日期：${g.release_date.date}` : "",
              g.genres?.length
                ? `类型：${g.genres.map((x) => x.description).filter(Boolean).join(" / ")}`
                : "",
              g.is_free
                ? "价格：免费游玩"
                : g.price_overview?.final_formatted
                  ? `国区价格：${g.price_overview.final_formatted}${
                      g.price_overview.discount_percent
                        ? `（-${g.price_overview.discount_percent}%）`
                        : ""
                    }`
                  : "",
            ]
              .filter(Boolean)
              .join(" · ");

            const aboutText = (g.about_the_game || g.short_description || "")
              .replace(/<br\s*\/?>/gi, "\n")
              .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
              .replace(/<[^>]+>/g, " ");
            const rawParas = decodeHtmlEntities(aboutText)
              .split(/\n+/)
              .map((p) => p.replace(/\s+/g, " ").trim())
              .filter((p) => p.length >= 12)
              .slice(0, 14);

            let finalParas = rawParas;
            let originalParagraphs: string[] | undefined;
            if (rawParas.length > 0 && !hasChinese(rawParas.slice(0, 3).join(" "))) {
              originalParagraphs = rawParas.slice(0, 10);
              finalParas = await translateBatchToChinese(originalParagraphs);
            }

            const paragraphs = [
              ...(metaLine ? [metaLine] : []),
              ...(finalParas.length > 0 ? finalParas : summary ? [summary] : []),
            ];
            const images = [
              ...(g.header_image ? [g.header_image] : []),
              ...(g.screenshots ?? [])
                .slice(0, 4)
                .map((s) => s.path_thumbnail || s.path_full || "")
                .filter(Boolean),
            ];
            payload = {
              ok: true,
              mode: "full_article",
              paragraphs,
              originalParagraphs,
              images,
              sourceTitle: g.name || title || undefined,
            };
          }
        }
      } catch {
        // fall through
      }
    }
  }
  // 2. Hacker News discussion item (comments + target article body)
  else if (url.includes("news.ycombinator.com/item?id=")) {
    const hn = await fetchHackerNewsItemDetail(url, extractReadableFromUrl);
    if (hn) payload = hn;
  }
  // 3. Weibo hot search topic -> related news coverage + full article body + AI event digest
  else if (category === "weibo" && title) {
    const related = await fetchRelatedStories(title, debugInfo);
    const headlines = related
      .map((r) =>
        r.summary
          ? `${r.title}（${r.source}）：${r.summary.slice(0, 100)}`
          : `${r.title}（${r.source}）`
      )
      .join("；");

    const [aiMap, extractedBody] = await Promise.all([
      related.length > 0
        ? runWorkersAiNumbered(
            "你是一位严谨的中文新闻编辑。请仅根据提供的相关报道标题与摘要，用 1 段 70-130 字的客观简体中文梳理该热搜话题的起因与重点；禁止编造原文未出现的人名、数字或结论。",
            [`热搜词条：${title}｜相关报道：${headlines}`],
            380,
            0.2
          )
        : Promise.resolve(null),
      related.length > 0
        ? extractFirstAccessibleRelated(related)
        : Promise.resolve(null),
    ]);

    const eventDigest = aiMap?.get(1) || "";
    const snippetParagraphs = related
      .map((r) => r.summary)
      .filter((s) => s && s.length >= 20)
      .slice(0, 3);

    const paragraphs =
      extractedBody?.paragraphs && extractedBody.paragraphs.length > 0
        ? extractedBody.paragraphs
        : snippetParagraphs.length > 0
          ? snippetParagraphs
          : [];

    payload = {
      ok: true,
      mode: extractedBody ? "full_article" : "topic_digest",
      paragraphs,
      images: extractedBody?.images ?? [],
      relatedStories: related,
      eventDigest,
      ...(debugInfo ? { debugInfo } : {}),
    };
  }
  // 4. Tech / Economy / Movies / general article URL extraction (try primary first to avoid extra search calls)
  else {
    const primaryExtracted = url ? await extractReadableFromUrl(url) : null;
    const related =
      !primaryExtracted && title ? await fetchRelatedStories(title, debugInfo) : [];

    const extracted =
      primaryExtracted ||
      (related.length > 0 ? await extractFirstAccessibleRelated(related) : null);

    if (extracted) {
      const sample = extracted.paragraphs.slice(0, 3).join(" ");
      let finalParagraphs = extracted.paragraphs;
      let originalParagraphs: string[] | undefined;

      // Translate foreign-language full text into Chinese cleanly
      if (!hasChinese(sample)) {
        const sliceToTranslate = extracted.paragraphs.slice(0, 12);
        originalParagraphs = sliceToTranslate;
        finalParagraphs = await translateBatchToChinese(sliceToTranslate);
      }

      payload = {
        ok: true,
        mode: "full_article",
        paragraphs: finalParagraphs,
        originalParagraphs,
        images: extracted.images,
        relatedStories: related.length > 0 ? related : undefined,
        sourceTitle: extracted.title || undefined,
      };
    } else if (related.length > 0 || summary) {
      payload = {
        ok: true,
        mode: "topic_digest",
        paragraphs: summary ? [summary] : [],
        images: [],
        relatedStories: related,
      };
    }
  }

  articleCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    payload,
  });

  if (edgeCache && payload.mode !== "summary_fallback") {
    try {
      await edgeCache.put(
        buildArticleEdgeKeyUrl(cacheKey),
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=1800",
          },
        })
      );
    } catch {
      // ignore edge cache write error
    }
  }

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
      "X-Cache": "MISS",
    },
  });
}
