import { apiClient } from '../client';
import type { SimilarContentResponse } from '../../types/content';

// 유사 컨텐츠 정보 가져오기
export const getSimilarContent = async (contentId: number): Promise<SimilarContentResponse['data']> => {
  try {
    const response = await apiClient.get<SimilarContentResponse>(`/content/${contentId}/similar`);
    const responseData = response.data;
    
    if (responseData.status !== 'SUCCESS') {
      throw new Error('API 응답이 실패했습니다.');
    }

    return responseData.data;
  } catch (error: any) {
    let errorMessage = '유사 컨텐츠 정보를 가져오는데 실패했습니다.';
    
    if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (error.message) {
      errorMessage = error.message;
    } else if (error.response?.status === 404) {
      errorMessage = '해당 컨텐츠의 유사 컨텐츠를 찾을 수 없습니다.';
    } else if (error.response?.status === 401) {
      errorMessage = '로그인이 필요합니다.';
    } else if (error.response?.status >= 500) {
      errorMessage = '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
    }
    
    throw new Error(errorMessage);
  }
};
