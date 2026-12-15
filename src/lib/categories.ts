import { CategoryMeta, NewsCategoryId } from "./types";

export const CATEGORY_LIST: CategoryMeta[] = [
  {
    id: "tech",
    name: "科技前沿",
    shortName: "科技 · AI简评",
    subtitle: "聚焦 AI 前沿动态，全中文呈现并附大白话新闻简评",
    ruleBadge: "AI 前沿 · 中文简评",
  },
  {
    id: "weibo",
    name: "微博热搜",
    shortName: "微博热搜 Top 10",
    subtitle: "全网社会与文娱公共议题综合热度榜，严格同步前十位",
    ruleBadge: "综合排名前 10",
  },
  {
    id: "global",
    name: "全球热帖",
    shortName: "全球热帖 Top 3",
    subtitle: "Bluesky 全站今日高赞前三帖与高赞前三神评（支持中英切换）",
    ruleBadge: "前三热帖 + 前三神评",
  },
  {
    id: "videos",
    name: "全球热门视频",
    shortName: "全球视频 · 热搜",
    subtitle: "结合 YouTube 当日高播视频与 Google 全球热搜趋势，看清全球大众今天都在围观什么",
    ruleBadge: "YouTube 热榜 + Google 热搜",
  },
  {
    id: "economy",
    name: "国内经济",
    shortName: "经济 · 重要文件",
    subtitle: "汇总国务院、发改委、央行、财政部等国内重要经济政策文件",
    ruleBadge: "国内重要文件",
  },
  {
    id: "music",
    name: "音乐新声",
    shortName: "音乐 · 完整版",
    subtitle: "仅收录每日新发布专辑与新单曲，接入网易云与 YouTube 支持完整播放",
    ruleBadge: "新专新歌 · 完整播放",
  },
  {
    id: "movies",
    name: "当月影视",
    shortName: "影视 · 当月新片",
    subtitle: "仅追踪当月新上映电影、电视剧与动漫，按豆瓣评分取前五",
    ruleBadge: "当月新上映 · 豆瓣前 5",
  },
  {
    id: "aesthetics",
    name: "审美积累",
    shortName: "审美 · 每日名画",
    subtitle: "每日推送一幅传世名画，附创作故事与审美解析（500字以内）",
    ruleBadge: "每日一画 · ≤500字",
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
