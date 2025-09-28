// 인플루언서 회원가입 폼 데이터
export interface InfluencerSignupFormData {
  profileImage: File | null;
  nickname: string;
  bio: string;
  birthDate: string;
  gender: 'MALE' | 'FEMALE' | '';
  email: string;
}

// 인플루언서 회원가입 요청 데이터
export interface InfluencerSignupRequest {
  profileImage: File;
  nickname: string;
  bio: string;
  birthDate: string;
  gender: 'MALE' | 'FEMALE';
  email: string;
}

// 인플루언서 정보 응답 데이터
export interface InfluencerInfo {
  nickname: string;
  gender: 'MALE' | 'FEMALE';
  birthday: string;
  email: string;
  influencerProfileImageUrl: string;
  bio: string;
}

// 플랫폼 계정 정보
export interface PlatformAccount {
  platformAccountId: number;
  platformTypeId: 'YOUTUBE' | 'INSTAGRAM' | 'NAVER';
  externalAccountId: string;
  accountNickname: string;
  accountUrl: string;
  accountProfileImageUrl: string;
  categoryTypeId?: number; // 카테고리 타입 ID (선택적)
}
