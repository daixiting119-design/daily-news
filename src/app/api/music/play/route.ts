import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function parseLengthToSeconds(lengthText?: string): number | null {
  if (!lengthText) return null;
  const parts = lengthText
    .trim()
    .split(":")
    .map((n) => Number.parseInt(n, 10));
  if (parts.some((n) => !Number.isFinite(n))) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

async function resolveNeteaseFullAudio(neteaseId: string): Promise<{
  url: string;
  durationSec: number;
} | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(
      `https://music.163.com/api/song/enhance/player/url?ids=[${encodeURIComponent(neteaseId)}]&br=320000`,
      {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
          Referer: "https://music.163.com/",
        },
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: Array<{
        url?: string | null;
        time?: number;
        freeTrialInfo?: unknown;
      }>;
    };
    const track = json?.data?.[0];
    // Reject VIP 30s trials (`freeTrialInfo` present) so we only serve genuine full songs
    if (track?.url && !track.freeTrialInfo) {
      return {
        url: track.url.replace(/^http:\/\//, "https://"),
        durationSec: Math.round((track.time ?? 0) / 1000),
      };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function resolveYoutubeVideoId(query: string): Promise<string | null> {
  if (!query.trim()) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3200);
  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
          "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
        },
      }
    );
    if (!res.ok) return null;
    const html = await res.text();
    const match = html.match(/var ytInitialData = (\{.+?\});<\/script>/);
    if (!match) {
      // Fallback regex if ytInitialData formatting differs
      const idMatch = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
      return idMatch?.[1] ?? null;
    }

    const data = JSON.parse(match[1]) as {
      contents?: {
        twoColumnSearchResultsRenderer?: {
          primaryContents?: {
            sectionListRenderer?: {
              contents?: Array<{
                itemSectionRenderer?: {
                  contents?: Array<{
                    videoRenderer?: {
                      videoId?: string;
                      lengthText?: { simpleText?: string };
                    };
                  }>;
                };
              }>;
            };
          };
        };
      };
    };

    const contents =
      data?.contents?.twoColumnSearchResultsRenderer?.primaryContents
        ?.sectionListRenderer?.contents?.[0]?.itemSectionRenderer?.contents ??
      [];

    for (const entry of contents) {
      const v = entry?.videoRenderer;
      if (!v?.videoId) continue;
      const secs = parseLengthToSeconds(v.lengthText?.simpleText);
      // Skip 1h+ playlists/compilations; pick individual tracks/MVs (< 12 min)
      if (secs !== null && secs > 720) continue;
      return v.videoId;
    }

    return contents.find((c) => c?.videoRenderer?.videoId)?.videoRenderer?.videoId ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const neteaseId = searchParams.get("id")?.trim() ?? "";
  const query = searchParams.get("q")?.trim() ?? "";
  const prefer = searchParams.get("prefer") === "youtube" ? "youtube" : "netease";

  if (prefer === "netease" && neteaseId) {
    const neteaseAudio = await resolveNeteaseFullAudio(neteaseId);
    if (neteaseAudio) {
      return NextResponse.json(
        {
          mode: "audio",
          url: neteaseAudio.url,
          durationSec: neteaseAudio.durationSec,
          source: "网易云音乐 · 完整版",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  if (query) {
    const videoId = await resolveYoutubeVideoId(query);
    if (videoId) {
      return NextResponse.json(
        {
          mode: "youtube",
          videoId,
          source: "YouTube · 完整版",
        },
        { headers: { "Cache-Control": "s-maxage=3600" } }
      );
    }
  }

  // Last resort if user preferred YouTube or query failed: still try NetEase audio
  if (neteaseId) {
    const neteaseAudio = await resolveNeteaseFullAudio(neteaseId);
    if (neteaseAudio) {
      return NextResponse.json(
        {
          mode: "audio",
          url: neteaseAudio.url,
          durationSec: neteaseAudio.durationSec,
          source: "网易云音乐 · 完整版",
        },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  return NextResponse.json(
    { error: "未找到可播放的完整音频或视频源" },
    { status: 404 }
  );
}
