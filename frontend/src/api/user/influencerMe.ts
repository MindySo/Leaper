import { apiClient } from '../client';
import type { InfluencerInfo } from '../../types/auth';

/**
 * 인플루언서 정보 조회
 * GET /api/v1/influencer
 */
export const getInfluencerInfo = async (): Promise<{ data: { status: string; data: InfluencerInfo } }> => {
  const response = await apiClient.get('/influencer');
  return response; // 전체 response 객체 반환
};
