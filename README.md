# 每日速递 · DAILY PULSE

基于 **Next.js (App Router + TypeScript + Tailwind CSS)** 实现的每日新闻推送 Web 应用，采用极简 **CGTN** 风格新闻排版，部署于 **Cloudflare Workers（OpenNext）**。

## 六大板块与规则

1. **科技前沿（AI 动态 · 全中文）**：聚合人工智能前沿动态，自动将英文资讯翻译为简体中文。
2. **微博热搜（综合排名前十）**：实时对接微博热搜榜，严格同步全站综合热度前 10 位。
3. **国内经济（重要文件）**：汇总国务院、国家发改委、央行、财政部、商务部等国内重要经济政策文件。
4. **音乐新声（每日新专辑 / 新单曲 · 支持直接听歌）**：仅收录每日新发布专辑、EP 与单曲，屏蔽演唱会/综艺/八卦，支持页面内直接播放试听。
5. **当月影视（当月新上映 · 豆瓣前五）**：仅追踪当月/当年新上映电影、电视剧与动漫（排除历史老片），按豆瓣评分取前五。
6. **审美积累（每日名画）**：每日推送一幅传世名画，附名画故事与审美解析（严格控制在 500 字以内）。

## 本地运行与 Cloudflare 部署

```bash
npm install
npm run dev       # 本地预览 http://localhost:3000
npm run cf:build  # 构建 Cloudflare Workers 产物 (.open-next)
npm run cf:deploy # 部署到 Cloudflare Workers
```
