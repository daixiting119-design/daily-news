# 每日速递 · DAILY PULSE

基于 **Next.js (App Router + TypeScript + Tailwind CSS)** 实现的每日新闻推送 Web 应用，采用极简 **CGTN** 风格新闻排版，部署于 **Cloudflare Workers（OpenNext）**。

## 七大板块与规则

1. **科技前沿（AI 动态 · 中文简评）**：聚合人工智能前沿动态，自动将英文资讯译为中文，并附通俗易懂的大白话新闻简评。
2. **微博热搜（综合排名前十）**：实时对接微博热搜榜，严格同步全站综合热度前 10 位。
3. **全球热帖（Bluesky / Reddit 前三帖子 + 前三神评）**：默认免 Key 实时拉取 Bluesky 全站高赞前三帖与前 3 条高赞评论（配置 `REDDIT_CLIENT_ID` / `REDDIT_CLIENT_SECRET` 后可自动切换 Reddit），附导读、折叠神评与中英切换。
4. **国内经济（重要文件）**：汇总国务院、国家发改委、央行、财政部、商务部等国内重要经济政策文件。
5. **音乐新声（每日新专辑 / 新单曲 · 网易云 & YouTube 完整播放）**：仅收录每日新发布专辑与单曲，屏蔽演唱会/综艺/八卦，支持页面内播放完整歌曲（优先网易云完整版音频，并可一键切换 YouTube 完整版）。
6. **当月影视（当月新上映 · 豆瓣前五）**：仅追踪当月/当年新上映电影、电视剧与动漫（排除历史老片），按豆瓣评分取前五。
7. **审美积累（每日名画）**：每日推送一幅传世名画，附名画故事与审美解析（严格控制在 500 字以内）。

## 本地运行与 Cloudflare 部署

```bash
npm install
npm run dev       # 本地预览 http://localhost:3000
npm run cf:build  # 构建 Cloudflare Workers 产物 (.open-next)
npm run cf:deploy # 部署到 Cloudflare Workers
```
