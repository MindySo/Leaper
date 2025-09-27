import { apiClient } from '../client';
import type { InfluencerInfo } from '../../types/auth';

/**
 * 타인 인플루언서 정보 조회
 * GET /api/v1/influencer/{influencerId}
 */
export const getInfluencerProfile = async (influencerId: number): Promise<InfluencerInfo> => {
  console.log('API 요청 URL:', `/influencer/${influencerId}`);
  const response = await apiClient.get(`/influencer/${influencerId}`);
  console.log('API 응답:', response.data);

  if (response.data.status === 'SUCCESS') {
    return response.data.data;
  }
  throw new Error('프로필 조회에 실패했습니다.');
};