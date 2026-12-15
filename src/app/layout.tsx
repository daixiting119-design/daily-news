import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "每日速递 · DAILY PULSE",
  description:
    "简洁权威的每日新闻推送平台：AI科技前沿（中文）、微博热搜综合前十、国内经济重要文件、每日新歌新专在线试听、当月新上映影视豆瓣前五、审美积累每日名画。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <meta
          httpEquiv="Content-Security-Policy"
          content="upgrade-insecure-requests"
        />
      </head>
      <body className="min-h-screen bg-white text-slate-900 antialiased selection:bg-red-100 selection:text-red-900 dark:bg-[#0b0f17] dark:text-slate-100 dark:selection:bg-red-900/40">
        {children}
      </body>
    </html>
  );
}
