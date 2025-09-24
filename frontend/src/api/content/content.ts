import { apiClient } from '../client';
import type { ContentModalData, CommentInsightResponse } from '../../types/content';

// 컨텐츠 상세 정보 API 응답 타입
interface ContentDetailResponse {
  status: string;
  data: {
    contentId: number;
    contentType: string;
    title: string;
    description: string;
    thumbnailUrl: string;
    contentUrl: string;
    durationSeconds: number;
    publishedAt: string;
    tags: string[];
    totalViews: number;
    totalLikes: number;
    totalComments: number;
    contentRank: number;
  };
}

// 컨텐츠 상세 정보 가져오기
export const getContentDetail = async (contentId: number): Promise<ContentModalData> => {
  try {
    const response = await apiClient.get<ContentDetailResponse>(`/content/${contentId}`);
    const responseData = response.data;
    
    if (responseData.status !== 'SUCCESS') {
      throw new Error('API 응답이 실패했습니다.');
    }

    const data = responseData.data;
    
    // API 응답을 ContentModalData 형태로 변환
    const contentData: ContentModalData = {
      contentId: data.contentId,
      title: data.title,
      description: data.description,
      thumbnailUrl: data.thumbnailUrl,
      contentUrl: data.contentUrl,
      durationSeconds: data.durationSeconds,
      publishedAt: data.publishedAt,
      tags: data.tags || [],
      contentType: data.contentType,
      platformType: 'YOUTUBE', // API에서 플랫폼 정보가 없으므로 기본값 설정
      viewCount: data.totalViews,
      likeCount: data.totalLikes,
      commentCount: data.totalComments,
      // contentRank는 모달에서 사용하지 않으므로 제외
    };

    return contentData;
  } catch (error: any) {
    let errorMessage = '알 수 없는 오류가 발생했습니다.';
    
    if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (error.message) {
      errorMessage = error.message;
    } else if (error.response?.status === 404) {
      errorMessage = '해당 컨텐츠를 찾을 수 없습니다.';
    } else if (error.response?.status === 401) {
      errorMessage = '로그인이 필요합니다.';
    } else if (error.response?.status >= 500) {
      errorMessage = '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
    }
    
    throw new Error(errorMessage);
  }
};

// 댓글 인사이트 정보 가져오기
export const getCommentInsight = async (contentId: number): Promise<CommentInsightResponse['data']> => {
  try {
    const response = await apiClient.get<CommentInsightResponse>(`/insight/commentInsight/content/${contentId}`);
    const responseData = response.data;
    
    if (responseData.status !== 'SUCCESS') {
      throw new Error('API 응답이 실패했습니다.');
    }

    return responseData.data;
  } catch (error: any) {
    let errorMessage = '댓글 인사이트 정보를 가져오는데 실패했습니다.';
    
    if (error.response?.data?.message) {
      errorMessage = error.response.data.message;
    } else if (error.message) {
      errorMessage = error.message;
    } else if (error.response?.status === 404) {
      errorMessage = '해당 컨텐츠의 댓글 인사이트를 찾을 수 없습니다.';
    } else if (error.response?.status === 401) {
      errorMessage = '로그인이 필요합니다.';
    } else if (error.response?.status >= 500) {
      errorMessage = '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
    }
    
    throw new Error(errorMessage);
  }
};
