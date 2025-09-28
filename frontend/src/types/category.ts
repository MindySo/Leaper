// 카테고리 관련 타입 정의

export interface Category {
  id: number;
  name: string;
  code: string;
  emoji: string;
}

// 카테고리 상수
export const CATEGORIES: Category[] = [
  { id: 1, name: 'IT', code: 'IT', emoji: '💻' },
  { id: 2, name: '뷰티', code: 'BEAUTY', emoji: '💄' },
  { id: 3, name: '여행', code: 'TRAVEL', emoji: '✈️' },
  { id: 4, name: '음식', code: 'FOOD', emoji: '🍔' },
  { id: 5, name: '게임', code: 'GAME', emoji: '🎮' },
  { id: 6, name: '음악', code: 'MUSIC', emoji: '🎵' },
  { id: 7, name: '패션', code: 'FASHION', emoji: '👗' },
  { id: 8, name: '펫', code: 'PET', emoji: '🐕' },
  { id: 9, name: '다큐', code: 'DOCUMENTARY', emoji: '📺' },
  { id: 10, name: '일상', code: 'LIFE', emoji: '☀️' },
  { id: 11, name: '운동', code: 'EXERCISE', emoji: '💪' },
  { id: 12, name: '기타', code: 'ETC', emoji: '📝' }
];

// 카테고리 ID 타입
export type CategoryId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

// 유틸리티 함수
export const getCategoryCode = (name: string): string | undefined => {
  return CATEGORIES.find(category => category.name === name)?.code;
};

export const getCategoryName = (code: string): string | undefined => {
  return CATEGORIES.find(category => category.code === code)?.name;
};

export const getCategoryByCode = (code: string): Category | undefined => {
  return CATEGORIES.find(category => category.code === code);
};

export const getCategoryByName = (name: string): Category | undefined => {
  return CATEGORIES.find(category => category.name === name);
};

