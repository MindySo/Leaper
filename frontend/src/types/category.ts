// 카테고리 관련 타입 정의

export interface Category {
  id: number;
  name: string;
  emoji: string;
}

// 카테고리 상수
export const CATEGORIES: Category[] = [
  { id: 1, name: 'IT', emoji: '💻' },
  { id: 2, name: '뷰티', emoji: '💄' },
  { id: 3, name: '여행', emoji: '✈️' },
  { id: 4, name: '게임', emoji: '🎮' },
  { id: 5, name: '음악', emoji: '🎵' },
  { id: 6, name: '패션', emoji: '👗' },
  { id: 7, name: '펫', emoji: '🐕' },
  { id: 8, name: '다큐', emoji: '📺' },
  { id: 9, name: '일상', emoji: '☀️' },
  { id: 10, name: '운동', emoji: '💪' },
  { id: 11, name: '기타', emoji: '📝' }
];

// 카테고리 ID 타입
export type CategoryId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

