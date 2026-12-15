import { NextRequest, NextResponse } from "next/server";
import {
  buildDailyDigestMarkdown,
  getCategorySection,
  getDailyFeed,
  LazySectionId,
} from "@/lib/news/aggregator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_SECTIONS = new Set<LazySectionId>([
  "tech",
  "weibo",
  "global",
  "videos",
  "economy",
  "music",
  "movies",
]);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const forceRefresh =
    searchParams.get("refresh") === "1" ||
    searchParams.get("refresh") === "true";
  const format = searchParams.get("format");
  const sectionParam = searchParams.get("section") as LazySectionId | null;

  try {
    if (sectionParam && VALID_SECTIONS.has(sectionParam)) {
      const part = await getCategorySection(sectionParam, forceRefresh);
      return NextResponse.json(part, {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      });
    }

    const feed = await getDailyFeed(forceRefresh);

    if (format === "markdown") {
      const md = buildDailyDigestMarkdown(feed);
      return new NextResponse(md, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      });
    }

    return NextResponse.json(feed, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error) {
    console.error("Failed to aggregate daily news:", error);
    return NextResponse.json(
      { error: "获取每日新闻失败，请稍后重试。" },
      { status: 500 }
    );
  }
}
