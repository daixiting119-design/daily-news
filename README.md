# 每日速递 · Daily Pulse

基于 **Next.js (App Router + TypeScript + Tailwind CSS)** 实现的每日新闻推送 Web 应用，支持 **Cloudflare Workers（OpenNext）** 与 **Vercel** 部署。

## 六大精选新闻分类与严格过滤规则

1. **科技资讯（AI 前沿动态）**：聚焦大模型、AI Agent、多模态、开源生态、算力芯片与具身智能。
2. **国内娱乐八卦（微博热搜前五）**：对接微博热搜接口与文娱热搜源，严格锁定热度前 5 位，展示 `爆 / 沸 / 热 / 新` 标识与实时热度。
3. **经济新闻（国内重要文件）**：聚焦国务院、国家发改委、中国人民银行、财政部、商务部、工信部等国内重要政策文件，自动提取发布机构与文件类型。
4. **音乐资讯（仅每日新专辑 / 新歌曲）**：对接 Apple Music 中国区新碟新歌源与纯净发行过滤器，**严格排除演唱会、巡演、综艺、绯闻、颁奖等无关新闻**，只保留每日新专辑、EP 与新单曲。
5. **影视资讯（当月新片/剧集/动漫豆瓣评分前五）**：覆盖电影、电视剧、动漫三大子分类，支持「综合 Top 5 / 新电影 Top 5 / 新电视剧 Top 5 / 新动漫 Top 5」切换，严格按豆瓣评分降序锁定前五。
6. **搞笑新闻**：每日轻松奇闻与段子，自动过滤负面新闻，支持「哈哈 +1」互动点赞。

## 本地运行

```bash
npm install
npm run dev
```

访问 `http://localhost:3000` 即可预览。

## 部署到 Cloudflare Workers（推荐，免 Vercel 账户）

项目已内置 `@opennextjs/cloudflare`、`open-next.config.ts` 与 `wrangler.jsonc`：

```bash
# 1. 登录 Cloudflare 账户
npx wrangler login

# 2. 构建并部署到 Cloudflare Workers
npm run cf:deploy
```

### 绑定 GitHub 自动部署（Cloudflare Workers Builds）

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Import a repository**，关联本 GitHub 仓库。
2. Build command 填：`npx @opennextjs/cloudflare build`
3. Deploy command 填：`npx wrangler deploy`
4. （可选）在环境变量中添加 `PUSH_WEBHOOK_URL`（飞书 / 钉钉 / 企业微信机器人地址）与 `CRON_SECRET`。

## 接口说明

- `GET /api/news`：获取当日聚合新闻 JSON（追加 `?refresh=1` 强制实时刷新，`?format=markdown` 获取 Markdown 推送简报）
- `GET /api/cron/daily-push`：每日定时刷新与 Webhook 推送接口
