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
  maxTokens = 900,
  temperature = 0.25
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

    const result = await ai.run("@cf/mistralai/mistral-small-3.1-24b-instruct", {
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: numberedInput },
      ],
      max_tokens: maxTokens,
      temperature,
    });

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
    const res = await fetch(url, { signal: controller.signal });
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

  // 1) Primary: Cloudflare Workers AI (idiomatic LLM translation)
  const aiRes = await translateBatchViaWorkersAi(texts);
  if (aiRes && aiRes.some((t) => hasChinese(t))) {
    return aiRes;
  }

  // 2) Secondary: Google Translate batch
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

  // 3) Tertiary: Parallel per-item translation via clients5.google.com + MyMemory
  const perItemResults = await Promise.all(
    texts.map(async (orig) => {
      const trimmed = applyGlossaryBeforeTranslate(orig.replace(/\r?\n/g, " ").trim());
      if (!trimmed || hasChinese(trimmed)) return orig;
      const c5 = await callGoogleClients5Translate(trimmed);
      if (c5 && hasChinese(c5)) return postProcessTranslation(c5);
      const gtx = await callGoogleTranslate(trimmed);
      if (gtx && hasChinese(gtx)) return postProcessTranslation(gtx);
      const mm = await callMyMemoryTranslate(trimmed);
      if (mm && hasChinese(mm)) return postProcessTranslation(mm);
      return orig;
    })
  );

  return perItemResults;
}
