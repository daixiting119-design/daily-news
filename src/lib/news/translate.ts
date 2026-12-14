/**
 * Ensures text displayed in the Tech AI section is presented in Simplified Chinese.
 * If an upstream headline or summary is in English, translates it via Google Translate's
 * lightweight public endpoint with graceful timeout and fallback.
 */

export function hasChinese(text: string): boolean {
  const cnMatches = text.match(/[\u4e00-\u9fff]/g) ?? [];
  return cnMatches.length >= 4;
}

export async function translateToChinese(text: string): Promise<string> {
  const cleaned = text.trim();
  if (!cleaned) return cleaned;
  if (hasChinese(cleaned)) return cleaned;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=zh-CN&dt=t&q=${encodeURIComponent(cleaned.slice(0, 600))}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
    });
    if (!res.ok) return cleaned;
    const data = await res.json();
    if (Array.isArray(data?.[0])) {
      const translated = data[0]
        .map((seg: unknown) => (Array.isArray(seg) ? String(seg[0] ?? "") : ""))
        .join("")
        .trim();
      if (translated) return translated;
    }
    return cleaned;
  } catch {
    return cleaned;
  } finally {
    clearTimeout(timer);
  }
}
