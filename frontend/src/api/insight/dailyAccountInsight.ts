import { apiClient } from '../client';

export interface DailyAccountInsight {
  score: number;
  category?: string;
  insights?: string;
  // 실제 API 응답에 맞춰 수정 필요
}

/**
 * 일일 계정 인사이트 조회
 * GET /api/v1/dailyAccountInsight/platformAccount/{platformAccountId}
 */
export const getDailyAccountInsight = async (platformAccountId: number): Promise<DailyAccountInsight> => {
  const response = await apiClient.get(`/dailyAccountInsight/platformAccount/${platformAccountId}`);

  if (response.data.status === 'SUCCESS') {
    return response.data.data;
  }
  throw new Error('AI 분석 결과 조회에 실패했습니다.');
};