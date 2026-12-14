import { NextRequest, NextResponse } from "next/server";
import { buildDailyDigestMarkdown, getDailyFeed } from "@/lib/news/aggregator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const forceRefresh =
    searchParams.get("refresh") === "1" ||
    searchParams.get("refresh") === "true";
  const format = searchParams.get("format");

  try {
    const feed = await getDailyFeed(forceRefresh);

    if (format === "markdown") {
      const md = buildDailyDigestMarkdown(feed);
      return new NextResponse(md, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Cache-Control": forceRefresh
            ? "no-store"
            : "public, max-age=180, s-maxage=900, stale-while-revalidate=3600",
        },
      });
    }

    return NextResponse.json(feed, {
      status: 200,
      headers: {
        "Cache-Control": forceRefresh
          ? "no-store"
          : "public, max-age=180, s-maxage=900, stale-while-revalidate=3600",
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
