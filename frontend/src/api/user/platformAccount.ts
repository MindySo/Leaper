import { apiClient } from '../client';

/**
 * 플랫폼 계정 목록 조회
 * GET /api/v1/platformAccount
 */
export const getPlatformAccounts = async () => {
  const response = await apiClient.get('/platformAccount');
  return response; // 전체 response 객체 반환
};
