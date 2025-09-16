// 회원가입 관련 타입들
export * from './signup';

// 공통 API 응답 타입
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
}
