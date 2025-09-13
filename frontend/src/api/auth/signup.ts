import { apiClient } from '../client';
import type { 
  InfluencerSignupRequest, 
  InfluencerSignupResponse, 
  NicknameCheckResponse,
  ApiResponse 
} from '../../types/auth';

/**
 * 인플루언서 회원가입
 * POST /api/v1/influencer/signup
 */
export const signupInfluencer = async (signupData: InfluencerSignupRequest) => {
  // FormData 생성 (파일 업로드를 위해)
  const formData = new FormData();
  formData.append('profileImage', signupData.profileImage);
  formData.append('nickname', signupData.nickname);
  formData.append('bio', signupData.bio);
  formData.append('birthDate', signupData.birthDate);
  formData.append('gender', signupData.gender);
  formData.append('providerTypeId', signupData.providerTypeId);
  formData.append('providerMemberId', signupData.providerMemberId);

  const response = await apiClient.post('/influencer/signup', formData);
  return response; // 전체 response 객체 반환
};

/**
 * 닉네임 중복 확인
 * GET /api/v1/member/duplicate?nickname={nickname}
 */
export const checkNicknameAvailability = async (nickname: string) => {
  const response = await apiClient.get(`/member/duplicate?nickname=${encodeURIComponent(nickname)}`);
  return response; // 전체 response 객체 반환
};
