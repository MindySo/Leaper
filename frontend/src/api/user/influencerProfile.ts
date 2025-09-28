import { apiClient } from '../client';
import type { InfluencerInfo } from '../../types/auth';

/**
 * 타인 인플루언서 정보 조회
 * GET /api/v1/influencer/{influencerId}
 */
export const getInfluencerProfile = async (influencerId: number): Promise<InfluencerInfo> => {
  const response = await apiClient.get(`/influencer/${influencerId}`);

  if (response.data.status === 'SUCCESS') {
    return response.data.data;
  }
  throw new Error('프로필 조회에 실패했습니다.');
};