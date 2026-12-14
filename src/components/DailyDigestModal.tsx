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
  const lines: string[] = [
    `📰 每日新闻推送｜${feed.displayDate} ${feed.weekday}（${feed.edition}）`,
    "━━━━━━━━━━━━━━━━━━━━━━",
    "",
    "🤖【科技资讯 · AI 前沿动态】",
    ...feed.categories.tech.items
      .slice(0, 5)
      .map((item, i) => `${i + 1}. ${item.title} [${item.tags.join("/")}]`),
    "",
    "🔥【国内娱乐八卦 · 微博热搜前五】",
    ...feed.categories.entertainment.items
      .slice(0, 5)
      .map(
        (item) =>
          `${item.rank}. ${item.hotTag ? `[${item.hotTag}] ` : ""}${item.title}（热度 ${item.heat}）`
      ),
    "",
    "🏛️【经济新闻 · 国内重要文件】",
    ...feed.categories.economy.items
      .slice(0, 5)
      .map((item, i) => `${i + 1}. 【${item.authority}·${item.docType}】${item.title}`),
    "",
    "🎵【音乐资讯 · 每日新专辑 / 新单曲】",
    ...feed.categories.music.items
      .slice(0, 5)
      .map(
        (item, i) =>
          `${i + 1}. [${item.releaseType}] ${item.artist} - ${item.title}（${item.releaseDate}）`
      ),
    "",
    `🎬【影视资讯 · ${feed.monthLabel}豆瓣评分前五】`,
    ...feed.categories.movies.allTop5
      .slice(0, 5)
      .map(
        (item) =>
          `${item.rank}. 【${item.mediaType}】《${item.title}》— 豆瓣 ${item.doubanScore.toFixed(1)} 分`
      ),
    "",
    "😂【搞笑新闻 · 今日乐子】",
    ...feed.categories.funny.items
      .slice(0, 4)
      .map((item, i) => `${i + 1}. ${item.title}`),
    "",
    "—— 由「每日速递 · Daily Pulse」自动汇总生成",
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
      const topEnt =
        feed.categories.entertainment.items[0]?.title ?? "微博热搜前五已更新";
      new Notification(`每日速递 · ${feed.displayDate}`, {
        body: `AI前沿：${topTech}\n热搜第一：${topEnt}`,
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
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl dark:border-stone-800 dark:bg-[#15181d]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-900 text-white dark:bg-amber-500 dark:text-stone-950">
              <Send className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-serif text-lg font-bold text-stone-900 dark:text-stone-50">
                今日推送简报
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {feed.displayDate} {feed.weekday} · {feed.edition} · 一键复制转发至微信 / 飞书 / 钉钉
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"
            aria-label="关闭弹窗"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          <pre className="whitespace-pre-wrap rounded-xl border border-stone-200 bg-stone-50 p-4 font-sans text-xs leading-relaxed text-stone-800 dark:border-stone-800 dark:bg-stone-950/60 dark:text-stone-200">
            {digestText}
          </pre>

          <div className="mt-4 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3.5 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200">
            <p className="font-semibold">
              ⏰ 每日自动定时推送已就绪（Cloudflare Workers / Vercel）
            </p>
            <p className="mt-1 leading-relaxed opacity-90">
              可通过外部定时任务或 Cron 每天北京时间 <strong>08:00</strong> 请求{" "}
              <code className="rounded bg-amber-200/60 px-1 py-0.5 dark:bg-amber-900/60">
                /api/cron/daily-push
              </code>{" "}
              刷新全站新闻；若在环境变量中配置{" "}
              <code className="rounded bg-amber-200/60 px-1 py-0.5 dark:bg-amber-900/60">
                PUSH_WEBHOOK_URL
              </code>
              ，还将自动推送完整简报至你的飞书 / 钉钉 / 企业微信群机器人。
            </p>
          </div>

          {notifyStatus && (
            <p className="mt-3 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              {notifyStatus}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 bg-stone-50/70 px-5 py-3.5 dark:border-stone-800 dark:bg-stone-900/40">
          <button
            type="button"
            onClick={handleTestNotification}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            <Bell className="h-3.5 w-3.5" />
            测试桌面推送通知
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-stone-800 dark:bg-amber-500 dark:text-stone-950 dark:hover:bg-amber-400"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                已复制全部推送文案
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
