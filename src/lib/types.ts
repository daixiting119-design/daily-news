export type NewsCategoryId =
  | "tech"
  | "weibo"
  | "global"
  | "videos"
  | "economy"
  | "music"
  | "movies"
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

export interface GlobalVideoItem {
  id: string;
  rank: number;
  title: string;
  originalTitle: string;
  trendKeyword: string;
  trendRegion: string;
  searchHeat: string;
  videoId: string;
  channel: string;
  viewCount: string;
  duration: string;
  publishedTime: string;
  thumbnailUrl: string;
  highlightSummary: string;
  relatedNewsTitle?: string;
  relatedNewsUrl?: string;
  source: string;
  url: string;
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

export interface GlobalHotPostItem {
  id: string;
  rank: number;
  title: string;
  originalTitle: string;
  plainSummary: string;
  subreddit?: string;
  platform: "Bluesky" | "Reddit" | "Hacker News";
  points: number;
  commentCount: number;
  author: string;
  url: string;
  discussionUrl: string;
  topComments: GlobalHotComment[];
  isLive: boolean;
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
    global: {
      items: GlobalHotPostItem[];
      sourceStatus: SourceStatus;
      fetchedFrom: string;
    };
    videos: {
      items: GlobalVideoItem[];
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
    aesthetics: {
      painting: AestheticPaintingItem;
      sourceStatus: SourceStatus;
      fetchedFrom: string;
    };
  };
}
