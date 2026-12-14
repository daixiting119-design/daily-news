import { CategoryMeta, NewsCategoryId } from "./types";

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    id: "tech",
    name: "科技资讯",
    shortName: "科技 · AI前沿",
    subtitle: "聚焦大模型、AI Agent、多模态、开源生态与算力突破",
    ruleBadge: "AI 前沿动态",
    accent: "text-blue-700 dark:text-blue-400",
    bgTint: "bg-blue-50/80 dark:bg-blue-950/30",
    borderTint: "border-blue-200/80 dark:border-blue-900/60",
  },
  {
    id: "entertainment",
    name: "国内娱乐八卦",
    shortName: "娱乐 · 热搜Top5",
    subtitle: "实时聚焦微博娱乐热搜榜，严格精选热度前五话题",
    ruleBadge: "微博热搜前 5",
    accent: "text-rose-700 dark:text-rose-400",
    bgTint: "bg-rose-50/80 dark:bg-rose-950/30",
    borderTint: "border-rose-200/80 dark:border-rose-900/60",
  },
  {
    id: "economy",
    name: "经济新闻",
    shortName: "经济 · 重磅文件",
    subtitle: "汇总国务院、发改委、央行、财政部等国内重要政策文件",
    ruleBadge: "国内重要文件",
    accent: "text-amber-800 dark:text-amber-400",
    bgTint: "bg-amber-50/80 dark:bg-amber-950/30",
    borderTint: "border-amber-200/80 dark:border-amber-900/60",
  },
  {
    id: "music",
    name: "音乐资讯",
    shortName: "音乐 · 新歌新专",
    subtitle: "纯净音乐发行雷达：仅收录每日新发布专辑与新单曲，屏蔽无关八卦",
    ruleBadge: "仅新专辑 / 新歌曲",
    accent: "text-violet-700 dark:text-violet-400",
    bgTint: "bg-violet-50/80 dark:bg-violet-950/30",
    borderTint: "border-violet-200/80 dark:border-violet-900/60",
  },
  {
    id: "movies",
    name: "影视资讯",
    shortName: "影视 · 豆瓣Top5",
    subtitle: "精选当月新上映电影、电视剧及动漫，按豆瓣评分严格锁定前五",
    ruleBadge: "当月豆瓣评分前 5",
    accent: "text-emerald-700 dark:text-emerald-400",
    bgTint: "bg-emerald-50/80 dark:bg-emerald-950/30",
    borderTint: "border-emerald-200/80 dark:border-emerald-900/60",
  },
  {
    id: "funny",
    name: "搞笑新闻",
    shortName: "搞笑 · 今日乐子",
    subtitle: "每天一点轻松奇闻与人类迷惑行为实录，治愈打工人心情",
    ruleBadge: "每日轻松一笑",
    accent: "text-orange-700 dark:text-orange-400",
    bgTint: "bg-orange-50/80 dark:bg-orange-950/30",
    borderTint: "border-orange-200/80 dark:border-orange-900/60",
  },
];

export const CATEGORY_MAP: Record<NewsCategoryId, CategoryMeta> =
  CATEGORY_LIST.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<NewsCategoryId, CategoryMeta>
  );
