import type { PlatformType } from './dashboard';

// 컨텐츠 모달 관련 타입들
export interface ContentModalData {
  contentId: number;
  title: string;
  description: string;
  thumbnailUrl: string;
  contentUrl: string;
  durationSeconds: number;
  publishedAt: string;
  tags: string[];
  contentType: string;
  platformType: PlatformType;
  // 상세 통계 정보
  viewCount?: number;
  likeCount?: number;
  commentCount?: number;
  shareCount?: number;
  engagementRate?: number;
  // 추가 메타데이터
  category?: string;
  hashtags?: string[];
  mentions?: string[];
  // AI 분석 데이터
  aiAnalysis?: {
    carrotFeedback: string[];
    stickFeedback: string[];
    sentimentFeedback: string[];
    likeScore: number | null;
    sentimentDescription: string;
  };
  // 유사 컨텐츠 데이터
  similarContent?: {
    contentId: number;
    accountNickname: string;
    externalAccountId: string;
    title: string;
    description: string;
    thumbnailUrl: string;
    contentUrl: string;
    durationSeconds: number | null;
    publishedAt: string;
    tags: string[];
    totalViews: number;
    totalLikes: number;
    totalComments: number;
  }[];
}

// 컨텐츠 모달 상태
export interface ContentModalState {
  isOpen: boolean;
  data: ContentModalData | null;
  isLoading: boolean;
  error: string | null;
}

// 컨텐츠 모달 액션
export type ContentModalAction = 
  | { type: 'OPEN_MODAL'; payload: ContentModalData }
  | { type: 'CLOSE_MODAL' }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null };

// 컨텐츠 상세 정보 API 응답
export interface ContentDetailResponse {
  status: string;
  data: {
    content: ContentModalData;
    analytics: {
      views: number;
      likes: number;
      comments: number;
      shares: number;
      engagementRate: number;
    };
    trends: {
      keyword: string;
      trendScore: number;
      relatedKeywords: string[];
    }[];
  };
}

// 댓글 인사이트 API 응답 타입
export interface CommentInsightResponse {
  status: string;
  data: {
    contentId: number;
    contentTitle: string;
    positiveComments: string[];
    negativeComments: string[];
    likeScore: number;
    summaryText: string;
    keywords: string[];
    modelVersion: string;
    snapshotDate: string;
  };
}

// 유사 컨텐츠 API 응답 타입
export interface SimilarContentResponse {
  status: string;
  data: {
    contents: {
      contentId: number;
      accountNickname: string;
      externalAccountId: string;
      title: string;
      description: string;
      thumbnailUrl: string;
      contentUrl: string;
      durationSeconds: number | null;
      publishedAt: string;
      tags: string[];
      totalViews: number;
      totalLikes: number;
      totalComments: number;
    }[];
  };
}
