// 카테고리 관련 타입 정의

export interface Category {
  id: number;
  name: string;
  emoji: string;
}

// 카테고리 상수
export const CATEGORIES: Category[] = [
  { id: 1, name: '운동', emoji: '💪' },
  { id: 2, name: '미용', emoji: '💄' },
  { id: 3, name: '여행', emoji: '✈️' },
  { id: 4, name: '요리', emoji: '🍳' },
  { id: 5, name: '게임', emoji: '🎮' },
  { id: 6, name: '음악', emoji: '🎵' },
  { id: 7, name: '영화', emoji: '🎬' },
  { id: 8, name: '책', emoji: '📚' },
  { id: 9, name: 'IT/기술', emoji: '💻' },
  { id: 10, name: '기타', emoji: '📝' }
];

// 카테고리 ID 타입
export type CategoryId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

