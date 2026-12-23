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
    id: "books",
    name: "热门图书",
    shortName: "图书 · 每月热门",
    subtitle: "同步豆瓣每月热门图书榜，精选当月读者最热议的高分好书",
    ruleBadge: "豆瓣每月热门",
  },
  {
    id: "games",
    name: "热门游戏",
    shortName: "游戏 · Steam当月",
    subtitle: "同步 Steam 当月发售热门游戏，呈现好评率、评测数、国区价格与简介",
    ruleBadge: "Steam 当月热门",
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
