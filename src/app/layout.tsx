import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "每日速递 · Daily Pulse | 六大精选每日新闻推送",
  description:
    "每日新闻推送平台：科技AI前沿动态、国内娱乐微博热搜前五、国内重要经济政策文件、每日新专辑与新歌曲、当月影视剧动漫豆瓣评分前五、搞笑新闻。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="min-h-screen bg-paper-50 text-ink-900 antialiased selection:bg-amber-200/70 dark:bg-[#0e1013] dark:text-stone-100 dark:selection:bg-amber-500/30">
        {children}
      </body>
    </html>
  );
}
