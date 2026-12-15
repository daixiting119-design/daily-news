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
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const articleCache = new Map<
  string,
  { expiresAt: number; payload: ArticleDetailResponse }
>();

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
  /copyright|版权所有|备案号|京ICP|沪ICP|粤ICP|扫码关注|微信扫一扫|责任编辑[:：]?$|上一篇|下一篇|相关阅读|点击查看|返回首页|免责声明|未经授权|违法和不良信息举报|广告热线/i;

function extractArticleFromHtml(
  html: string,
  baseUrl: string
): {
  title: string;
  paragraphs: string[];
  images: string[];
} {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : "";

  // Check og:image
  const images: string[] = [];
  const ogImg =
    html.match(
      /<meta[^>]+(?:property|name)=["']og:image["'][^>]+content=["']([^"']+)["']/i
    )?.[1] ||
    html.match(
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image["']/i
    )?.[1];
  if (ogImg) {
    try {
      const resolved = new URL(ogImg, baseUrl).toString();
      if (resolved.startsWith("http")) images.push(resolved);
    } catch {
      // ignore
    }
  }

  // Strip scripts, styles, nav, header, footer, aside
  const cleanedHtml = html
    .replace(/<(script|style|noscript|svg|nav|header|footer|aside|form)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");

  // Prefer <article> or <main> block if reasonably substantial
  const articleMatch =
    cleanedHtml.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ||
    cleanedHtml.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const candidateScope =
    articleMatch && articleMatch[1].length > 400 ? articleMatch[1] : cleanedHtml;

  const pMatches = [
    ...candidateScope.matchAll(/<(?:p|h2|h3|blockquote|li)[^>]*>([\s\S]*?)<\/(?:p|h2|h3|blockquote|li)>/gi),
  ];

  const seen = new Set<string>();
  const paragraphs: string[] = [];

  for (const m of pMatches) {
    const text = stripTags(m[1]);
    if (text.length < 18) continue;
    if (BOILERPLATE_RE.test(text)) continue;
    if (seen.has(text)) continue;
    seen.add(text);
    paragraphs.push(text);
    if (paragraphs.length >= 28) break;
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

async function fetchBlueskyThreadDetail(
  bskyUrl: string
): Promise<ArticleDetailResponse | null> {
  const m = bskyUrl.match(/bsky\.app\/profile\/([^/]+)\/post\/([^/?#]+)/);
  if (!m) return null;
  const handle = decodeURIComponent(m[1]);
  const rkey = decodeURIComponent(m[2]);
  const atUri = `at://${handle}/app.bsky.feed.post/${rkey}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(
      `https://public.api.bsky.app/xrpc/app.bsky.feed.getPostThread?uri=${encodeURIComponent(atUri)}&depth=1`,
      { signal: controller.signal }
    );
    if (!res.ok) return null;

    interface BskyImage {
      fullsize?: string;
      thumb?: string;
    }
    interface BskyNode {
      post?: {
        uri: string;
        author?: { handle?: string; displayName?: string };
        record?: { text?: string };
        embed?: {
          images?: BskyImage[];
          media?: { images?: BskyImage[] };
          external?: { uri?: string; title?: string; description?: string; thumb?: string };
        };
        likeCount?: number;
        replyCount?: number;
      };
      replies?: Array<{ post?: BskyNode["post"] }>;
    }

    const json = (await res.json()) as { thread?: BskyNode };
    const mainPost = json.thread?.post;
    if (!mainPost) return null;

    const fullText = (mainPost.record?.text ?? "").trim();
    const rawParas = fullText
      .split(/\n{1,}/)
      .map((s) => s.trim())
      .filter(Boolean);

    const images: string[] = [];
    for (const img of mainPost.embed?.images ?? mainPost.embed?.media?.images ?? []) {
      const src = img.fullsize || img.thumb;
      if (src) images.push(src);
    }

    const rawReplies = (json.thread?.replies ?? [])
      .map((r) => r.post)
      .filter((p): p is NonNullable<BskyNode["post"]> => Boolean(p?.record?.text?.trim()))
      .sort((a, b) => (b.likeCount ?? 0) - (a.likeCount ?? 0))
      .slice(0, 10);

    const toTranslate = [...rawParas, ...rawReplies.map((r) => r.record!.text!.trim())];
    const translated = await translateBatchToChinese(toTranslate);

    const translatedParas = rawParas.map((orig, i) => translated[i] || orig);
    const comments: GlobalHotComment[] = rawReplies.map((r, i) => {
      const orig = r.record!.text!.trim();
      const cn = translated[rawParas.length + i] || orig;
      return {
        id: `detail-c-${r.uri.split("/").pop() ?? i}`,
        author: r.author?.displayName?.trim() || r.author?.handle || "用户",
        text: cn,
        originalText: orig,
        score: r.likeCount ?? 0,
        replyCount: r.replyCount ?? 0,
      };
    });

    const ext = mainPost.embed?.external;
    return {
      ok: true,
      mode: "social_thread",
      paragraphs: translatedParas,
      originalParagraphs: rawParas,
      images,
      comments,
      externalCard:
        ext?.title && ext?.uri
          ? {
              title: ext.title,
              description: ext.description || "",
              url: ext.uri,
            }
          : undefined,
    };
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

async function fetchRelatedStories(query: string): Promise<RelatedStory[]> {
  const cleanQ = query.replace(/[《》【】#"]/g, " ").trim().slice(0, 48);
  if (!cleanQ) return [];
  const rssUrl = buildGoogleNewsRssUrl(`${cleanQ} when:7d`);
  const items = await fetchRssFeed(rssUrl, "相关报道", 2600);
  return items.slice(0, 5).map((r) => ({
    title: r.title,
    summary: r.description,
    source: r.source,
    url: r.link,
    publishedAt: r.pubDate,
  }));
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = (searchParams.get("c") || "tech") as NewsCategoryId;
  const url = (searchParams.get("url") || "").trim();
  const title = (searchParams.get("title") || "").trim();
  const summary = (searchParams.get("summary") || "").trim();
  const neteaseId = (searchParams.get("neteaseId") || "").trim();

  const cacheKey = `${category}|${neteaseId}|${url}|${title.slice(0, 40)}`;
  const cached = articleCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return NextResponse.json(cached.payload, {
      headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" },
    });
  }

  let payload: ArticleDetailResponse = {
    ok: true,
    mode: "summary_fallback",
    paragraphs: summary ? [summary] : [],
    images: [],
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
  // 2. Bluesky full social thread
  else if (category === "global" && url.includes("bsky.app/profile/")) {
    const thread = await fetchBlueskyThreadDetail(url);
    if (thread) payload = thread;
  }
  // 3. Weibo hot search topic -> real news reports explaining why it's trending
  else if (category === "weibo" && title) {
    const related = await fetchRelatedStories(title);
    let eventDigest = "";
    if (related.length > 0) {
      const headlines = related
        .map((r) => `${r.title}（${r.source}）`)
        .join("；");
      const aiMap = await runWorkersAiNumbered(
        "你是一位严谨的中文新闻编辑。请仅根据提供的相关报道标题，用 1 段 70-120 字的客观简体中文梳理该热搜话题的背景脉络；禁止编造新闻里未出现的人名、数字或结论。保留 [1] 编号。",
        [`热搜词条：${title}｜相关新闻：${headlines}`],
        350,
        0.2
      );
      eventDigest = aiMap?.get(1) || "";
    }
    payload = {
      ok: true,
      mode: "topic_digest",
      paragraphs: summary ? [summary] : [],
      images: [],
      relatedStories: related,
      eventDigest,
    };
  }
  // 4. Tech / Economy / Movies / general article URL extraction
  else {
    const safeUrl = isSafePublicHttpUrl(url);
    const isGoogleWrapper =
      safeUrl?.hostname === "news.google.com" &&
      safeUrl.pathname.includes("/articles/");

    const [html, related] = await Promise.all([
      safeUrl && !isGoogleWrapper ? fetchHtmlWithCharset(safeUrl.toString()) : Promise.resolve(null),
      title && (isGoogleWrapper || category === "movies" || category === "economy")
        ? fetchRelatedStories(title)
        : Promise.resolve([]),
    ]);

    if (html) {
      const extracted = extractArticleFromHtml(html, safeUrl!.toString());
      if (extracted.paragraphs.length >= 2) {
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
          images: extracted.images,
          relatedStories: related,
        };
      }
    } else if (related.length > 0 || title) {
      const fallbackRelated = related.length > 0 ? related : await fetchRelatedStories(title);
      payload = {
        ok: true,
        mode: "topic_digest",
        paragraphs: summary ? [summary] : [],
        images: [],
        relatedStories: fallbackRelated,
      };
    }
  }

  articleCache.set(cacheKey, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    payload,
  });

  return NextResponse.json(payload, {
    headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800" },
  });
}
