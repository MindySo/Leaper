import type { ContentType } from '../types/dashboard';

// 콘텐츠 타입 정보 인터페이스
export interface ContentTypeInfo {
  label: string;
  color: string;
}

// 콘텐츠 타입 매핑
const CONTENT_TYPE_MAP: Record<ContentType, ContentTypeInfo> = {
  'VIDEO_SHORT': { label: '숏츠', color: '#FF6B9D' },
  'VIDEO_LONG': { label: '긴 영상', color: '#4ECDC4' },
  'POST': { label: '포스트', color: '#45B7D1' },
  'BLOG': { label: '블로그', color: '#96CEB4' }
};

// 콘텐츠 타입 정보를 가져오는 함수
export const getContentTypeInfo = (type: string): ContentTypeInfo => {
  return CONTENT_TYPE_MAP[type as ContentType] || { label: type, color: '#6C757D' };
};

// 콘텐츠 타입 라벨만 가져오는 함수
export const getContentTypeLabel = (type: string): string => {
  return getContentTypeInfo(type).label;
};

// 모든 콘텐츠 타입 라벨 매핑 객체
export const CONTENT_TYPE_LABELS: Record<string, string> = {
  'VIDEO_SHORT': '숏츠',
  'VIDEO_LONG': '긴 영상',
  'POST': '포스트',
  'BLOG': '블로그'
};
