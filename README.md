# 每日速递 · Daily Pulse

基于 **Next.js (App Router + TypeScript + Tailwind CSS)** 实现的每日新闻推送 Web 应用，原生适配 **Vercel** 一键部署与定时推送（Vercel Cron Jobs）。

## 六大精选新闻分类与严格过滤规则

1. **科技资讯（AI 前沿动态）**：聚焦大模型、AI Agent、多模态、开源生态、算力芯片与具身智能。
2. **国内娱乐八卦（微博热搜前五）**：对接微博热搜接口与文娱热搜源，严格锁定热度前 5 位，展示 `爆 / 沸 / 热 / 新` 标识与实时热度。
3. **经济新闻（国内重要文件）**：聚焦国务院、国家发改委、中国人民银行、财政部、商务部、工信部等国内重要政策文件，自动提取发布机构与文件类型。
4. **音乐资讯（仅每日新专辑 / 新歌曲）**：对接 Apple Music 中国区新碟新歌源与纯净发行过滤器，**严格排除演唱会、巡演、综艺、绯闻、颁奖等无关新闻**，只保留每日新专辑、EP 与新单曲。
5. **影视资讯（当月新片/剧集/动漫豆瓣评分前五）**：覆盖电影、电视剧、动漫三大子分类，支持「综合 Top 5 / 新电影 Top 5 / 新电视剧 Top 5 / 新动漫 Top 5」切换，严格按豆瓣评分降序锁定前五。
6. **搞笑新闻**：每日轻松奇闻与段子，自动过滤负面新闻，支持「哈哈 +1」互动点赞。

## 核心功能

- **多源实时抓取 + 优雅降级**：服务端并行拉取各分类实时 RSS/JSON 接口；若个别外部源在云端受限，自动切换为结构化精选缓存源，并在页面标注「实时抓取 / 精选缓存」状态。
- **今日推送简报**：一键汇总六大分类为标准推送文案，支持复制到微信 / 飞书 / 钉钉，并支持测试浏览器桌面推送通知。
- **Vercel 每日自动推送**：内置 `vercel.json` 定时任务（每天北京时间 08:00 触发 `/api/cron/daily-push`），配置 `PUSH_WEBHOOK_URL` 即可自动推送到飞书 / 钉钉 / 企业微信群机器人。
- **实用阅读体验**：全局关键词检索、本地收藏夹、日间/夜间主题切换、响应式排版。

## 本地运行

```bash
npm install
npm run dev
```

访问 `http://localhost:3000` 即可预览。

## 部署到 Vercel

1. 将当前项目代码推送至 GitHub / GitLab / Bitbucket 仓库（或直接使用 `npx vercel`）。
2. 在 [Vercel](https://vercel.com) 导入该仓库，框架自动识别为 **Next.js**，点击 **Deploy** 即可上线。
3. （可选）在 Vercel 项目 **Settings → Environment Variables** 中添加：
   - `CRON_SECRET`：保护 `/api/cron/daily-push` 定时任务接口
   - `PUSH_WEBHOOK_URL`：飞书 / 钉钉 / 企业微信机器人 Webhook 地址，用于每日早 8:00 自动推送简报

## API 接口

- `GET /api/news`：获取当日聚合新闻 JSON（追加 `?refresh=1` 强制实时刷新，`?format=markdown` 获取 Markdown 推送简报）
- `GET /api/cron/daily-push`：Vercel Cron 每日定时刷新与 Webhook 推送接口
