import { apiClient, signupClient } from '../../client';
import type { 
  InfluencerSignupRequest
} from '../../../types/auth';

/**
 * 인플루언서 회원가입
 * POST /api/v1/influencer/signup
 */
export const signupInfluencer = async (signupData: InfluencerSignupRequest, registrationToken: string) => {
  // FormData 생성 (파일 업로드를 위해)
  const formData = new FormData();
  formData.append('profileImage', signupData.profileImage);
  formData.append('nickname', signupData.nickname);
  formData.append('bio', signupData.bio);
  formData.append('birthDate', signupData.birthDate);
  formData.append('gender', signupData.gender);
  formData.append('email', signupData.email);


  // Authorization 헤더 설정
  const response = await signupClient.post('/influencer/signup', formData, {
    headers: {
      'Authorization': `Bearer ${registrationToken}`,
      'Content-Type': 'multipart/form-data'
    }
  });
  return response; // 전체 response 객체 반환
};

/**
 * 닉네임 중복 확인
 * GET /api/v1/member/duplicate?nickname={nickname}
 */
export const checkNicknameAvailability = async (nickname: string) => {
  const response = await signupClient.get(`/influencer/duplicate?nickname=${encodeURIComponent(nickname)}`);
  return response; // 전체 response 객체 반환
};

/**
 * 인플루언서 계정 탈퇴
 * DELETE /api/v1/influencer/delete?email={email}
 */
export const deleteInfluencerAccount = async (email: string) => {
  const response = await apiClient.delete(`/influencer/delete?email=${encodeURIComponent(email)}`);
  return response; // 전체 response 객체 반환
};

