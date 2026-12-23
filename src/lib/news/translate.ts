/**
 * Translates English headlines and social posts into natural, idiomatic Simplified Chinese.
 * Prefers Cloudflare Workers AI (`@cf/mistralai/mistral-small-3.1-24b-instruct`) via `env.AI`
 * binding (free tier, natural slang/context understanding, zero IP rate limits),
 * with Google Translate & MyMemory fallbacks for non-Worker environments.
 */

export function hasChinese(text: string): boolean {
  const cnMatches = text.match(/[\u4e00-\u9fff]/g) ?? [];
  return cnMatches.length >= 4;
}

function applyGlossaryBeforeTranslate(text: string): string {
  return text
    .replace(/\bAsahi Linux\b/gi, "Asahi Linux")
    .replace(/\bTIL\b/g, "今天才知道")
    .replace(/\bELI5\b/g, "通俗解释")
    .replace(/\bAITA\b/g, "这事算我错吗")
    .replace(/\bCMV\b/g, "欢迎反驳我")
    .replace(/\bIMO\b/g, "在我看来")
    .replace(/\bTBH\b/g, "说实话");
}

function postProcessTranslation(text: string): string {
  return text
    .replace(/朝日 Linux/g, "Asahi Linux")
    .replace(/拉斯特/g, "Rust")
    .trim();
}

interface WorkersAiBinding {
  run: (
    model: string,
    input: {
      messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
      max_tokens?: number;
      temperature?: number;
    }
  ) => Promise<{
    response?: string;
    choices?: Array<{ message?: { content?: string } }>;
  }>;
}

let aiCooldownUntil = 0;

export async function runWorkersAiNumbered(
  systemPrompt: string,
  items: string[],
  maxTokens = 700,
  temperature = 0.25,
  timeoutMs = 4500
): Promise<Map<number, string> | null> {
  if (items.length === 0) return null;
  if (Date.now() < aiCooldownUntil) return null;
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = await getCloudflareContext({ async: true });
    const ai = (ctx?.env as { AI?: WorkersAiBinding } | undefined)?.AI;
    if (!ai?.run) return null;

    const numberedInput = items
      .map((t, i) => `[${i + 1}] ${t.replace(/\r?\n/g, " ").trim()}`)
      .join("\n");

    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeoutPromise = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), timeoutMs);
    });

    const aiPromise = ai
      .run("@cf/meta/llama-3.1-8b-instruct-fast", {
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: numberedInput },
        ],
        max_tokens: maxTokens,
        temperature,
      })
      .finally(() => {
        if (timer) clearTimeout(timer);
      });

    const result = await Promise.race([aiPromise, timeoutPromise]);
    if (!result) return null;

    const rawOutput =
      result?.response ||
      result?.choices?.[0]?.message?.content ||
      "";
    if (!rawOutput) return null;

    const map = new Map<number, string>();
    for (const line of rawOutput.split(/\r?\n/)) {
      const m = line.match(/^\s*\[(\d+)\]\s*(.+)$/);
      if (m) {
        const cleaned = m[2].replace(/^\*\*(.+)\*\*$/, "$1").trim();
        if (cleaned) {
          map.set(Number.parseInt(m[1], 10), cleaned);
        }
      }
    }

    if (map.size === 0 && items.length === 1) {
      const single = rawOutput.replace(/^\s*\[1\]\s*/, "").trim();
      if (single) map.set(1, single);
    }

    return map.size > 0 ? map : null;
  } catch {
    // Pause Workers AI briefly if daily free neuron quota or rate limit was hit
    aiCooldownUntil = Date.now() + 5 * 60 * 1000;
    return null;
  }
}

async function translateBatchViaWorkersAi(
  texts: string[]
): Promise<string[] | null> {
  const prepared = texts.map((t) => applyGlossaryBeforeTranslate(t));
  const map = await runWorkersAiNumbered(
    "你是一位资深中文新闻编辑兼海外社交媒体翻译。请把下面以 [1]、[2]... 编号的英文条目逐条意译为自然、地道、口语化且通顺的简体中文（专有名词如 Mar-a-Lago 译作海湖庄园，Bald Eagle 译作白头海雕，遇到英文热梗/反讽要译出原本语气，不要生硬直译）。必须严格保留相同编号 [1]、[2]... 每条一行，不要输出任何额外解释或多余内容。",
    prepared,
    900,
    0.25
  );
  if (!map || map.size < Math.ceil(texts.length / 2)) return null;

  return texts.map((orig, i) => {
    const val = map.get(i + 1);
    return val ? postProcessTranslation(val) : orig;
  });
}

async function callGoogleTranslate(text: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2200);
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

async function callGoogleClients5Translate(text: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2400);
  try {
    const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=zh-CN&q=${encodeURIComponent(text.slice(0, 1200))}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && Array.isArray(data[0]) && typeof data[0][0] === "string") {
      return data[0][0].trim() || null;
    }
    if (Array.isArray(data) && typeof data[0] === "string") {
      return data[0].trim() || null;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

interface BingAuthState {
  ig: string;
  key: string;
  token: string;
  cookie: string;
  expiresAt: number;
}

let cachedBingAuth: BingAuthState | null = null;

async function getBingAuth(forceRefresh = false): Promise<BingAuthState | null> {
  if (!forceRefresh && cachedBingAuth && Date.now() < cachedBingAuth.expiresAt) {
    return cachedBingAuth;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch("https://www.bing.com/translator", {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    if (!res.ok) return null;
    const html = await res.text();
    const ig = html.match(/IG:"([^"]+)"/)?.[1];
    const pm = html.match(/params_AbusePreventionHelper\s*=\s*\[(\d+),"([^"]+)",(\d+)\]/);
    if (!ig || !pm) return null;
    const hdrs = res.headers as Headers & { getSetCookie?: () => string[] };
    const cookieList = hdrs.getSetCookie ? hdrs.getSetCookie() : [];
    const cookie = cookieList.map((c) => c.split(";")[0]).filter(Boolean).join("; ");
    cachedBingAuth = {
      ig,
      key: pm[1],
      token: pm[2],
      cookie,
      expiresAt: Date.now() + 8 * 60 * 1000,
    };
    return cachedBingAuth;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function translateChunkViaBing(
  chunk: string[],
  auth: BingAuthState
): Promise<string[] | null> {
  if (chunk.length === 0) return [];
  const cleanChunk = chunk.map((t) =>
    applyGlossaryBeforeTranslate(t.replace(/\r?\n/g, " ").replace(/@@@/g, " ").trim())
  );
  const sep = "\n@@@\n";
  const joined = cleanChunk.join(sep);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3200);
  try {
    const body = new URLSearchParams({
      fromLang: "en",
      to: "zh-Hans",
      text: joined,
      token: auth.token,
      key: auth.key,
    }).toString();
    const res = await fetch(
      `https://www.bing.com/ttranslatev3?isVertical=1&&IG=${encodeURIComponent(auth.ig)}&IID=translator.5023.1`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
          Referer: "https://www.bing.com/translator",
          ...(auth.cookie ? { Cookie: auth.cookie } : {}),
        },
        body,
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{
      translations?: Array<{ text?: string }>;
    }>;
    const translated = data?.[0]?.translations?.[0]?.text;
    if (!translated) return null;
    if (chunk.length === 1) {
      return hasChinese(translated) ? [postProcessTranslation(translated)] : null;
    }
    const parts = translated.split(/\s*@@@\s*/);
    if (parts.length !== chunk.length || !parts.some((p) => hasChinese(p))) {
      return null;
    }
    return parts.map((p, idx) =>
      p.trim() ? postProcessTranslation(p.trim()) : chunk[idx]
    );
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function translateBatchViaBing(texts: string[]): Promise<string[] | null> {
  const auth = await getBingAuth();
  if (!auth) return null;

  // Chunk into <= 820 char batches so Bing API accepts each chunk in 1 POST
  const chunks: Array<{ start: number; items: string[] }> = [];
  let curItems: string[] = [];
  let curLen = 0;
  let curStart = 0;

  texts.forEach((t, idx) => {
    const cleanLen = Math.min(t.length, 400) + 6;
    if (curItems.length > 0 && (curLen + cleanLen > 820 || curItems.length >= 10)) {
      chunks.push({ start: curStart, items: curItems });
      curItems = [];
      curLen = 0;
      curStart = idx;
    }
    curItems.push(t.slice(0, 400));
    curLen += cleanLen;
  });
  if (curItems.length > 0) {
    chunks.push({ start: curStart, items: curItems });
  }

  const out = [...texts];
  let anySucceeded = false;

  const results = await Promise.all(
    chunks.map((c) => translateChunkViaBing(c.items, auth))
  );

  results.forEach((res, cIdx) => {
    if (!res) return;
    const start = chunks[cIdx].start;
    res.forEach((val, offset) => {
      if (hasChinese(val)) {
        out[start + offset] = val;
        anySucceeded = true;
      }
    });
  });

  if (!anySucceeded) {
    cachedBingAuth = null;
    return null;
  }
  return out;
}

async function translateBatchViaClients5Post(texts: string[]): Promise<string[] | null> {
  const chunks: Array<{ start: number; items: string[] }> = [];
  let cur: string[] = [];
  let curLen = 0;
  let start = 0;

  texts.forEach((t, idx) => {
    const s = applyGlossaryBeforeTranslate(t.replace(/\r?\n/g, " ").trim()).slice(0, 400);
    if (cur.length > 0 && (cur.length >= 10 || curLen + s.length > 1400)) {
      chunks.push({ start, items: cur });
      cur = [];
      curLen = 0;
      start = idx;
    }
    cur.push(s);
    curLen += s.length;
  });
  if (cur.length > 0) chunks.push({ start, items: cur });

  const out = [...texts];
  let anySucceeded = false;

  await Promise.all(
    chunks.map(async (c) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2800);
      try {
        const params = new URLSearchParams();
        params.append("sl", "auto");
        params.append("tl", "zh-CN");
        for (const item of c.items) {
          params.append("q", item || ".");
        }
        const res = await fetch("https://clients5.google.com/translate_a/t?client=dict-chrome-ex", {
          method: "POST",
          signal: controller.signal,
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
          },
          body: params.toString(),
        });
        if (!res.ok) return;
        const data = (await res.json()) as unknown[];
        if (!Array.isArray(data)) return;
        c.items.forEach((_, offset) => {
          const entry = data[offset];
          const text = Array.isArray(entry)
            ? typeof entry[0] === "string"
              ? entry[0]
              : ""
            : typeof entry === "string"
              ? entry
              : "";
          if (text && hasChinese(text)) {
            out[c.start + offset] = postProcessTranslation(text);
            anySucceeded = true;
          }
        });
      } catch {
        // ignore
      } finally {
        clearTimeout(timer);
      }
    })
  );

  return anySucceeded ? out : null;
}

async function callMyMemoryTranslate(text: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2200);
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
  const cleaned = applyGlossaryBeforeTranslate(text.trim());
  if (!cleaned) return cleaned;
  if (hasChinese(cleaned)) return cleaned;

  const aiRes = await translateBatchViaWorkersAi([cleaned]);
  if (aiRes?.[0] && hasChinese(aiRes[0])) return aiRes[0];

  const bingRes = await translateBatchViaBing([cleaned]);
  if (bingRes?.[0] && hasChinese(bingRes[0])) return bingRes[0];

  const [c5Res, googleRes] = await Promise.all([
    callGoogleClients5Translate(cleaned),
    callGoogleTranslate(cleaned),
  ]);
  if (c5Res && hasChinese(c5Res)) return postProcessTranslation(c5Res);
  if (googleRes && hasChinese(googleRes)) return postProcessTranslation(googleRes);

  const myMemoryRes = await callMyMemoryTranslate(cleaned);
  if (myMemoryRes && hasChinese(myMemoryRes)) return postProcessTranslation(myMemoryRes);

  return c5Res || googleRes ? postProcessTranslation(c5Res || googleRes || "") : text.trim();
}

const SEP = "\n[[[SEP]]]\n";

export async function translateBatchToChinese(
  texts: string[]
): Promise<string[]> {
  if (texts.length === 0) return [];
  if (texts.every((t) => !t.trim() || hasChinese(t))) {
    return texts;
  }

  // 1) Primary: Bing LLM-backed batch translation (~400-600ms, 1-2 requests, saves Workers AI neurons)
  const bingRes = await translateBatchViaBing(texts);
  if (bingRes && bingRes.some((t) => hasChinese(t))) {
    return bingRes;
  }

  // 2) Secondary: Google clients5 multi-q POST batch (~400ms, 1-2 requests)
  const c5BatchRes = await translateBatchViaClients5Post(texts);
  if (c5BatchRes && c5BatchRes.some((t) => hasChinese(t))) {
    return c5BatchRes;
  }

  // 3) Tertiary: Fast Cloudflare Workers AI 8B batch translation
  const aiRes = await translateBatchViaWorkersAi(texts);
  if (aiRes && aiRes.some((t) => hasChinese(t))) {
    return aiRes;
  }

  // 4) Quaternary: Google gtx batch + capped MyMemory fallback
  const joined = texts
    .map((t) => applyGlossaryBeforeTranslate(t.replace(/\r?\n/g, " ").trim()))
    .join(SEP);
  if (joined.length <= 1350) {
    const batchRes = await callGoogleTranslate(joined);
    if (batchRes) {
      const parts = batchRes.split(/\s*\[\[\[SEP\]\]\]\s*/);
      if (parts.length === texts.length && parts.some((p) => hasChinese(p))) {
        return parts.map((p, idx) =>
          p.trim() ? postProcessTranslation(p.trim()) : texts[idx]
        );
      }
    }
  }

  const capped = texts.slice(0, 8);
  const tail = texts.slice(8);
  const perItemResults = await Promise.all(
    capped.map(async (orig) => {
      const trimmed = applyGlossaryBeforeTranslate(orig.replace(/\r?\n/g, " ").trim());
      if (!trimmed || hasChinese(trimmed)) return orig;
      const gtx = await callGoogleTranslate(trimmed);
      if (gtx && hasChinese(gtx)) return postProcessTranslation(gtx);
      const mm = await callMyMemoryTranslate(trimmed);
      if (mm && hasChinese(mm)) return postProcessTranslation(mm);
      return orig;
    })
  );

  return [...perItemResults, ...tail];
}
