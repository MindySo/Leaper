import { apiClient } from '../../client';
import type { 
  PlatformAccountRequest
} from '../../../types/auth';

// 채널 연결 API
export const connectChannel = async (platform: string) => {
  const response = await apiClient.get(`http://localhost:8080/connect/oauth2/authorization/${platform}`);
  return response;
};

// 플랫폼 계정 등록 API
export const registerPlatformAccounts = async (accounts: PlatformAccountRequest[]) => {
  const response = await apiClient.post('/platformAccount', accounts);
  return response;
};
