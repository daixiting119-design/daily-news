import { NextRequest, NextResponse } from "next/server";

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

async function fetchImageUpstream(
  targetUrl: string,
  referer?: string
): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const headers: Record<string, string> = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
    };
    if (referer) {
      headers.Referer = referer;
    }
    const res = await fetch(targetUrl, {
      redirect: "follow",
      signal: controller.signal,
      headers,
    });
    return res;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rawUrl = (searchParams.get("url") || "").trim();
  const rawRef = (searchParams.get("ref") || "").trim();

  const target = isSafePublicHttpUrl(rawUrl);
  if (!target) {
    return NextResponse.json({ error: "Invalid image URL" }, { status: 400 });
  }

  const safeRef = rawRef ? isSafePublicHttpUrl(rawRef) : null;
  const preferredReferer = safeRef ? `${safeRef.origin}/` : `${target.origin}/`;

  let upstream = await fetchImageUpstream(target.toString(), preferredReferer);
  if (!upstream || upstream.status === 403 || upstream.status === 401) {
    // Retry once without Referer for CDNs requiring empty Referer
    upstream = await fetchImageUpstream(target.toString());
  }

  if (!upstream || !upstream.ok || !upstream.body) {
    return new NextResponse(null, { status: 404 });
  }

  const ctype = (upstream.headers.get("content-type") || "").toLowerCase();
  if (!ctype.startsWith("image/") && !ctype.includes("octet-stream")) {
    return new NextResponse(null, { status: 404 });
  }

  return new NextResponse(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": ctype.startsWith("image/") ? ctype : "image/jpeg",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
