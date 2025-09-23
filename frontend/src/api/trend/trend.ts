import { apiClient } from '../client';

// 트렌드 키워드 응답 타입
export interface TrendKeywordsResponse {
  status: string;
  data: {
    keywords: string[];
  };
}

// 인기 트렌드 키워드 조회
export const getTrendKeywords = async (): Promise<TrendKeywordsResponse> => {
  const response = await apiClient.get('/insight/trend/google');
  return response.data;
};
