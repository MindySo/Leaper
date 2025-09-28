import { apiClient } from '../../client';

// 인플루언서 정보 수정 요청 타입
export interface UpdateInfluencerRequest {
  profileImage?: File;
  nickname?: string;
  email?: string;
  bio?: string;
  birthDate?: string;
  gender?: 'MALE' | 'FEMALE';
}

// 인플루언서 정보 수정 응답 타입
export interface UpdateInfluencerResponse {
  status: string;
  data: {
    nickname: string;
    gender: string;
    birthday: string;
    email: string;
    influencerProfileImageUrl: string;
    bio: string;
  };
}

// 인플루언서 정보 수정 API
export const updateInfluencer = async (data: UpdateInfluencerRequest): Promise<UpdateInfluencerResponse> => {
  const formData = new FormData();
  
  // 파일이 있으면 추가
  if (data.profileImage) {
    formData.append('profileImage', data.profileImage);
  }
  
  // 다른 필드들 추가
  if (data.nickname) formData.append('nickname', data.nickname);
  if (data.email) formData.append('email', data.email);
  if (data.bio) formData.append('bio', data.bio);
  if (data.birthDate) formData.append('birthDate', data.birthDate);
  if (data.gender) formData.append('gender', data.gender);

  const response = await apiClient.patch('/influencer', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  
  return response.data;
};
