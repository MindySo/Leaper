// 플랫폼 타입 (기존 signup.ts에서 재사용)
export type PlatformType = 'YOUTUBE' | 'INSTAGRAM' | 'NAVER';

// 컨텐츠 타입
export type ContentType = 'VIDEO_SHORT' | 'VIDEO_LONG' | 'POST' | 'BLOG';

// 게시물 인터페이스
export interface Post {
  contentId: number;
  contentType: ContentType;
  title: string;
  description: string;
  thumbnailUrl: string;
  contentUrl: string;
  durationSeconds: number;
  publishedAt: string;
  tags: string[];
}

// 인기 컨텐츠 인터페이스
export interface PopularContent {
  contentId: number;
  title: string;
  thumbnailUrl: string;
  viewCount: number;
  likeCount: number;
  durationSeconds: number;
  publishedAt: string;
  snapshotDate: string;
}

// 채널 통계 인터페이스
export interface ChannelStats {
  totalViews?: number;
  totalSubscribers?: number;
  totalPosts?: number;
  totalFollowers?: number;
  totalFollowing?: number;
  totalNeighbors?: number;
  likeScore?: number;
}

// 채널 데이터 인터페이스
export interface ChannelData {
  platformType: PlatformType;
  accountNickname: string;
  accountUrl: string;
  accountProfileImageUrl: string;
  stats: ChannelStats;
  recentPosts: Post[];
}

// API Response 인터페이스들
export interface ChannelPostsResponse {
  status: string;
  data: {
    contents: Post[];
  };
}

export interface ChannelStatsResponse {
  status: string;
  data: {
    platformTypeId: PlatformType;
    stats: ChannelStats;
  };
}

// 인기 컨텐츠 API 응답
export interface PopularContentResponse {
  status: string;
  data: {
    popularContents: PopularContent[];
  };
}

// 조회수 차트 데이터 인터페이스
export interface AccountViewsData {
  platformAccountId: number;
  platformTypeId: string;
  totalViews: number;
  snapshotDate: string;
}

export interface DailyTypeInsightData {
  platformAccountId: number;
  platformTypeId: string;
  contentTypeId: string;
  todayViews: number;
  todayContents: number;
  todayLikes: number;
  monthViews: number;
  monthContents: number;
  monthLikes: number;
  totalViews: number;
  totalContents: number;
  totalLikes: number;
  snapshotDate: string;
}

export interface MonthlyTypeInsightData {
  platformAccountId: number;
  platformTypeId: string;
  contentTypeId: string;
  monthViews: number;
  monthContents: number;
  monthLikes: number;
  totalViews: number;
  totalContents: number;
  totalLikes: number;
  snapshotDate: string;
}

export interface TypeInsightResponse {
  status: string;
  data: {
    dailyTypeInsights: DailyTypeInsightData[];
    monthlyTypeInsights: MonthlyTypeInsightData[];
  };
  code: string | null;
}

export interface ViewsChartResponse {
  status: string;
  data: {
    dailyAccountViews: AccountViewsData[];
    monthlyAccountViews: AccountViewsData[];
  };
  code: string | null;
}

// 컴포넌트 Props 인터페이스들
export interface ChannelBasicInfoProps {
  platformType: PlatformType;
  accountNickname: string;
  stats: ChannelStats;
}

export interface RecentPostsProps {
  platformType: PlatformType;
  posts: Post[];
}
