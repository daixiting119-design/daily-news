import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Resolves a NetEase Cloud Music track ID to an HTTPS full-song MP3 redirect
 * so `<audio src="/api/music/stream?id=...">` can start playing synchronously
 * inside the user's click event without an async pre-flight fetch blocking autoplay.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();

  if (!id || !/^\d+$/.test(id)) {
    return NextResponse.json({ error: "Invalid track id" }, { status: 400 });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);

  try {
    // 1) Try NetEase official outer MP3 endpoint (works for full non-VIP tracks)
    const outerRes = await fetch(
      `https://music.163.com/song/media/outer/url?id=${id}.mp3`,
      {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
          Referer: "https://music.163.com/",
        },
      }
    );

    const loc = outerRes.headers.get("location");
    if (loc && loc.includes("music.126.net") && !loc.includes("/404")) {
      const httpsLoc = loc.replace(/^http:\/\//, "https://");
      return NextResponse.redirect(httpsLoc, 302);
    }
  } catch {
    // Fall through to browser-side direct redirect
  } finally {
    clearTimeout(timer);
  }

  // 2) Fallback: let the user's own browser follow NetEase outer URL directly (avoids edge IP geo-limits)
  return NextResponse.redirect(
    `https://music.163.com/song/media/outer/url?id=${id}.mp3`,
    302
  );
}
