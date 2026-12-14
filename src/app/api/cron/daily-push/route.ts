import { NextRequest, NextResponse } from "next/server";
import { buildDailyDigestMarkdown, getDailyFeed } from "@/lib/news/aggregator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Vercel Cron endpoint configured in vercel.json (`0 0 * * *` = 08:00 Asia/Shanghai).
 * Refreshes the daily news cache and optionally sends the formatted digest to PUSH_WEBHOOK_URL.
 */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const feed = await getDailyFeed(true);
  const markdown = buildDailyDigestMarkdown(feed);

  let webhookDelivered = false;
  const webhookUrl = process.env.PUSH_WEBHOOK_URL;

  if (webhookUrl) {
    try {
      // Compatible with Feishu, DingTalk, WeCom, or custom JSON webhook receivers
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          msg_type: "text",
          msgtype: "markdown",
          content: { text: markdown },
          markdown: {
            title: `每日新闻推送 · ${feed.displayDate}`,
            content: markdown,
            text: markdown,
          },
          text: markdown,
          date: feed.date,
          edition: feed.edition,
        }),
      });
      webhookDelivered = res.ok;
    } catch (err) {
      console.error("Daily push webhook delivery failed:", err);
    }
  }

  return NextResponse.json({
    ok: true,
    date: feed.date,
    edition: feed.edition,
    liveCategoriesCount: feed.liveCategoriesCount,
    webhookConfigured: Boolean(webhookUrl),
    webhookDelivered,
    updatedAt: feed.updatedAt,
  });
}
