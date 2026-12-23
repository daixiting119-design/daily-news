export type NewsCategoryId =
  | "tech"
  | "weibo"
  | "economy"
  | "music"
  | "movies"
  | "books"
  | "games"
  | "aesthetics";

export interface CategoryMeta {
  id: NewsCategoryId;
  name: string;
  shortName: string;
  subtitle: string;
  ruleBadge: string;
}

export interface TechNewsItem {
  id: string;
  title: string;
  summary: string;
  commentary: string;
  source: string;
  url: string;
  publishedAt: string;
  tags: string[];
  isLive: boolean;
}

export interface WeiboHotItem {
  id: string;
  rank: number;
  title: string;
  summary: string;
  category: string;
  heat: string;
  hotTag: "爆" | "沸" | "热" | "新" | "";
  source: string;
  url: string;
  publishedAt: string;
  isLive: boolean;
}

export interface GlobalHotComment {
  id: string;
  author: string;
  text: string;
  originalText?: string;
  score?: number;
  replyCount: number;
}

export interface EconomyPolicyItem {
  id: string;
  title: string;
  summary: string;
  authority: string;
  docType: string;
  keyPoints: string[];
  source: string;
  url: string;
  publishedAt: string;
  isLive: boolean;
}

export interface MusicReleaseItem {
  id: string;
  neteaseId?: string;
  youtubeVideoId?: string;
  title: string;
  artist: string;
  albumName?: string;
  releaseType: "新专辑" | "新单曲" | "EP";
  summary: string;
  genre: string;
  coverUrl?: string;
  previewUrl?: string;
  durationSec?: number;
  releaseDate: string;
  source: string;
  url: string;
  isLive: boolean;
}

export type MediaSubType = "电影" | "电视剧" | "动漫";

export interface MovieMediaItem {
  id: string;
  rank: number;
  title: string;
  mediaType: MediaSubType;
  doubanScore: number;
  releaseMonth: string;
  genres: string[];
  directorOrStudio: string;
  summary: string;
  posterUrl?: string;
  url: string;
  isLive: boolean;
}

export interface BookHotItem {
  id: string;
  rank: number;
  title: string;
  author: string;
  publisher: string;
  pubDate: string;
  doubanScore: number;
  ratingCount: number;
  trend?: "new" | "up" | "down" | "flat";
  monthLabel: string;
  tags: string[];
  summary: string;
  coverUrl?: string;
  url: string;
  isLive: boolean;
}

export interface SteamGameItem {
  id: string;
  appId: number;
  rank: number;
  title: string;
  developer: string;
  releaseDate: string;
  releaseMonth: string;
  reviewLabel: string;
  positivePercent: number;
  reviewCount: number;
  priceText: string;
  originalPriceText?: string;
  discountPercent?: number;
  summary: string;
  coverUrl: string;
  url: string;
  isLive: boolean;
}

export interface AestheticPaintingItem {
  id: string;
  title: string;
  originalTitle: string;
  artist: string;
  year: string;
  museum: string;
  medium: string;
  imageUrl: string;
  sourceUrl: string;
  story: string;
  analysis: string;
  totalChars: number;
}

export type SourceStatus = "live" | "fallback";

export interface DailyFeedPayload {
  date: string;
  displayDate: string;
  weekday: string;
  edition: string;
  updatedAt: string;
  monthLabel: string;
  liveCategoriesCount: number;
  categories: {
    tech: {
      items: TechNewsItem[];
      sourceStatus: SourceStatus;
      fetchedFrom: string;
    };
    weibo: {
      items: WeiboHotItem[];
      sourceStatus: SourceStatus;
      fetchedFrom: string;
    };
    economy: {
      items: EconomyPolicyItem[];
      sourceStatus: SourceStatus;
      fetchedFrom: string;
    };
    music: {
      items: MusicReleaseItem[];
      sourceStatus: SourceStatus;
      fetchedFrom: string;
    };
    movies: {
      allTop5: MovieMediaItem[];
      byType: {
        电影: MovieMediaItem[];
        电视剧: MovieMediaItem[];
        动漫: MovieMediaItem[];
      };
      sourceStatus: SourceStatus;
      fetchedFrom: string;
    };
    books: {
      items: BookHotItem[];
      chartUpdatedAt?: string;
      sourceStatus: SourceStatus;
      fetchedFrom: string;
    };
    games: {
      items: SteamGameItem[];
      sourceStatus: SourceStatus;
      fetchedFrom: string;
    };
    aesthetics: {
      painting: AestheticPaintingItem;
      sourceStatus: SourceStatus;
      fetchedFrom: string;
    };
  };
}
