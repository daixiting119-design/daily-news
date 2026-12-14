export type NewsCategoryId =
  | "tech"
  | "entertainment"
  | "economy"
  | "music"
  | "movies"
  | "funny";

export interface CategoryMeta {
  id: NewsCategoryId;
  name: string;
  shortName: string;
  subtitle: string;
  ruleBadge: string;
  accent: string;
  bgTint: string;
  borderTint: string;
}

export interface TechNewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  tags: string[];
  isLive: boolean;
}

export interface EntertainmentItem {
  id: string;
  rank: number;
  title: string;
  summary: string;
  heat: string;
  hotTag: "爆" | "沸" | "热" | "新" | "";
  source: string;
  url: string;
  publishedAt: string;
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
  title: string;
  artist: string;
  releaseType: "新专辑" | "新单曲" | "EP";
  summary: string;
  genre: string;
  coverUrl?: string;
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

export interface FunnyNewsItem {
  id: string;
  title: string;
  summary: string;
  punchline: string;
  tag: string;
  source: string;
  url: string;
  publishedAt: string;
  baseLaughs: number;
  isLive: boolean;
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
    entertainment: {
      items: EntertainmentItem[];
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
    funny: {
      items: FunnyNewsItem[];
      sourceStatus: SourceStatus;
      fetchedFrom: string;
    };
  };
}
