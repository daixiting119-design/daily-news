"use client";

import React, { useMemo, useState } from "react";
import { Bell, Check, Copy, Send, X } from "lucide-react";
import { DailyFeedPayload } from "@/lib/types";

interface Props {
  feed: DailyFeedPayload;
  open: boolean;
  onClose: () => void;
}

function buildClientDigestText(feed: DailyFeedPayload): string {
  const p = feed.categories.aesthetics.painting;
  const lines: string[] = [
    `每日新闻推送｜${feed.displayDate} ${feed.weekday}（${feed.edition}）`,
    "━━━━━━━━━━━━━━━━━━━━━━━━",
    "",
    "【科技前沿 · AI 动态与简评】",
    ...feed.categories.tech.items
      .slice(0, 5)
      .map(
        (item, i) =>
          `${i + 1}. ${item.title}\n   简评：${item.commentary}`
      ),
    "",
    "【微博热搜 · 综合排名前十】",
    ...feed.categories.weibo.items
      .slice(0, 10)
      .map(
        (item) =>
          `${item.rank}. ${item.hotTag ? `[${item.hotTag}] ` : ""}${item.title}（${item.category} · 热度 ${item.heat}）`
      ),
    "",
    "【国内经济 · 重要文件】",
    ...feed.categories.economy.items
      .slice(0, 5)
      .map((item, i) => `${i + 1}. 【${item.authority}·${item.docType}】${item.title}`),
    "",
    "【音乐新声 · 每日新专辑 / 新单曲】",
    ...feed.categories.music.items
      .slice(0, 5)
      .map(
        (item, i) =>
          `${i + 1}. [${item.releaseType}] ${item.artist} - ${item.title}（${item.releaseDate}）`
      ),
    "",
    `【当月影视 · ${feed.monthLabel} 新上映豆瓣前五】`,
    ...feed.categories.movies.allTop5
      .slice(0, 5)
      .map(
        (item) =>
          `${item.rank}. 【${item.mediaType}】《${item.title}》— 豆瓣 ${item.doubanScore.toFixed(1)} 分`
      ),
    "",
    `【热门图书 · ${feed.monthLabel} 豆瓣每月热门榜】`,
    ...(feed.categories.books?.items ?? [])
      .slice(0, 5)
      .map(
        (item) =>
          `${item.rank}. 《${item.title}》— ${item.author}（豆瓣 ${item.doubanScore.toFixed(1)} 分）`
      ),
    "",
    `【热门游戏 · ${feed.monthLabel} Steam 当月热门新游】`,
    ...(feed.categories.games?.items ?? [])
      .slice(0, 5)
      .map(
        (item) =>
          `${item.rank}. ${item.title} — ${item.reviewLabel}（${item.positivePercent}% · ${item.priceText}）`
      ),
    "",
    `【审美积累 · 今日名画】${p.title}（${p.artist}，${p.year}）`,
    `故事：${p.story}`,
    `解析：${p.analysis}`,
    "",
    "—— 由「每日速递 · DAILY PULSE」自动生成",
  ];
  return lines.join("\n");
}

export function DailyDigestModal({ feed, open, onClose }: Props) {
  const [copied, setCopied] = useState(false);
  const [notifyStatus, setNotifyStatus] = useState<string>("");

  const digestText = useMemo(() => buildClientDigestText(feed), [feed]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(digestText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleTestNotification = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setNotifyStatus("当前浏览器不支持桌面推送通知");
      return;
    }

    let permission = Notification.permission;
    if (permission === "default") {
      permission = await Notification.requestPermission();
    }

    if (permission === "granted") {
      const topTech = feed.categories.tech.items[0]?.title ?? "AI 前沿动态已更新";
      const topWeibo = feed.categories.weibo.items[0]?.title ?? "微博热搜前十已更新";
      new Notification(`每日速递 · ${feed.displayDate}`, {
        body: `AI前沿：${topTech}\n微博热搜第一：${topWeibo}`,
      });
      setNotifyStatus("已发送一条测试推送通知到你的桌面！");
    } else {
      setNotifyStatus("浏览器通知权限未开启，请在地址栏权限中允许通知。");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111622]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center bg-[#c8102e] text-white">
              <Send className="h-3.5 w-3.5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-950 dark:text-white">
                今日推送简报
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {feed.displayDate} {feed.weekday} · {feed.edition} · 一键复制转发至微信 / 飞书 / 钉钉
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 transition-colors hover:text-slate-800 dark:hover:text-slate-200"
            aria-label="关闭弹窗"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <pre className="whitespace-pre-wrap border border-slate-200 bg-slate-50 p-4 font-sans text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200">
            {digestText}
          </pre>

          <div className="mt-4 border-l-2 border-[#c8102e] bg-slate-50 p-3.5 text-xs text-slate-700 dark:bg-slate-900/60 dark:text-slate-300">
            <p className="font-semibold">
              每日自动定时推送已就绪（Cloudflare Workers / Webhook）
            </p>
            <p className="mt-1 leading-relaxed opacity-90">
              可通过定时任务每天北京时间 <strong>08:00</strong> 请求{" "}
              <code className="bg-slate-200 px-1 py-0.5 dark:bg-slate-800">
                /api/cron/daily-push
              </code>{" "}
              刷新全站内容；若配置环境变量{" "}
              <code className="bg-slate-200 px-1 py-0.5 dark:bg-slate-800">
                PUSH_WEBHOOK_URL
              </code>
              ，将自动向飞书 / 钉钉 / 企业微信群发送本简报。
            </p>
          </div>

          {notifyStatus && (
            <p className="mt-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {notifyStatus}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900/40">
          <button
            type="button"
            onClick={handleTestNotification}
            className="inline-flex items-center gap-1.5 border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Bell className="h-3.5 w-3.5" />
            测试桌面推送通知
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 bg-[#c8102e] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#a00d25]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                已复制全部简报
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                一键复制今日简报
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
