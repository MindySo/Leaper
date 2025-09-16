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
