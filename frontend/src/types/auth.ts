// 인플루언서 회원가입 폼 데이터
export interface InfluencerSignupFormData {
  profileImage: File | null;
  nickname: string;
  bio: string;
  birthDate: string;
  gender: 'MALE' | 'FEMALE' | '';
  providerTypeId: string;
  providerMemberId: string;
}

// 인플루언서 회원가입 요청 데이터
export interface InfluencerSignupRequest {
  profileImage: File;
  nickname: string;
  bio: string;
  birthDate: string;
  gender: 'MALE' | 'FEMALE';
  providerTypeId: string;
  providerMemberId: string;
}

// API 응답 타입
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

// 인플루언서 회원가입 응답
export interface InfluencerSignupResponse {
  userId: string;
  nickname: string;
  message: string;
}

// 닉네임 중복 확인 응답
export interface NicknameCheckResponse {
  available: boolean;
  message: string;
}
