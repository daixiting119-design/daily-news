/**
 * Ensures text is translated into Simplified Chinese.
 * Uses Google Translate GTX first and falls back to MyMemory if rate-limited,
 * plus a batch helper to minimize concurrent outbound translation requests.
 */

export function hasChinese(text: string): boolean {
  const cnMatches = text.match(/[\u4e00-\u9fff]/g) ?? [];
  return cnMatches.length >= 4;
}

async function callGoogleTranslate(text: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=${encodeURIComponent(text.slice(0, 1400))}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data?.[0])) {
      const translated = data[0]
        .map((seg: unknown) => (Array.isArray(seg) ? String(seg[0] ?? "") : ""))
        .join("")
        .trim();
      return translated || null;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callMyMemoryTranslate(text: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text.slice(0, 480))}&langpair=en|zh-CN`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      responseStatus?: number;
      responseData?: { translatedText?: string };
    };
    const translated = data?.responseData?.translatedText?.trim();
    if (translated && data.responseStatus === 200) {
      return translated;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function translateToChinese(text: string): Promise<string> {
  const cleaned = text.trim();
  if (!cleaned) return cleaned;
  if (hasChinese(cleaned)) return cleaned;

  const googleRes = await callGoogleTranslate(cleaned);
  if (googleRes && hasChinese(googleRes)) return googleRes;

  const myMemoryRes = await callMyMemoryTranslate(cleaned);
  if (myMemoryRes && hasChinese(myMemoryRes)) return myMemoryRes;

  return googleRes || cleaned;
}

const SEP = "\n[[[SEP]]]\n";

export async function translateBatchToChinese(
  texts: string[]
): Promise<string[]> {
  if (texts.length === 0) return [];
  if (texts.every((t) => !t.trim() || hasChinese(t))) {
    return texts;
  }

  const joined = texts.map((t) => t.replace(/\r?\n/g, " ").trim()).join(SEP);
  if (joined.length <= 1350) {
    const batchRes = await callGoogleTranslate(joined);
    if (batchRes) {
      const parts = batchRes.split(/\s*\[\[\[SEP\]\]\]\s*/);
      if (parts.length === texts.length && parts.some((p) => hasChinese(p))) {
        return parts.map((p, idx) => p.trim() || texts[idx]);
      }
    }
  }

  // Fallback sequentially (avoids burst rate limiting)
  const out: string[] = [];
  for (const t of texts) {
    out.push(await translateToChinese(t));
  }
  return out;
}
