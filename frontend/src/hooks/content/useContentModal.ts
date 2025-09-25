import { useReducer, useCallback } from 'react';
import { getContentDetail, getCommentInsight, getSimilarContent } from '../../api/content';
import type { ContentModalState, ContentModalAction, ContentModalData } from '../../types/content';

// 초기 상태
const initialState: ContentModalState = {
  isOpen: false,
  data: null,
  isLoading: false,
  error: null,
};

// 리듀서 함수
const contentModalReducer = (
  state: ContentModalState,
  action: ContentModalAction
): ContentModalState => {
  switch (action.type) {
    case 'OPEN_MODAL':
      return {
        ...state,
        isOpen: true,
        data: action.payload,
        error: null,
      };
    case 'CLOSE_MODAL':
      return {
        ...state,
        isOpen: false,
        data: null,
        error: null,
      };
    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload,
      };
    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload,
        isLoading: false,
      };
    default:
      return state;
  }
};

// 컨텐츠 모달 훅
export const useContentModal = () => {
  const [state, dispatch] = useReducer(contentModalReducer, initialState);

  // 모달 열기
  const openModal = useCallback((contentData: ContentModalData) => {
    dispatch({ type: 'OPEN_MODAL', payload: contentData });
  }, []);

  // 모달 닫기
  const closeModal = useCallback(() => {
    dispatch({ type: 'CLOSE_MODAL' });
  }, []);

  // 로딩 상태 설정
  const setLoading = useCallback((loading: boolean) => {
    dispatch({ type: 'SET_LOADING', payload: loading });
  }, []);

  // 에러 상태 설정
  const setError = useCallback((error: string | null) => {
    dispatch({ type: 'SET_ERROR', payload: error });
  }, []);

  // 컨텐츠 상세 정보 가져오기 (API 호출)
  const fetchContentDetail = useCallback(async (contentId: number) => {
    try {
      setLoading(true);
      setError(null);

      // 1. 먼저 컨텐츠 상세 정보 가져오기
      const contentData = await getContentDetail(contentId);
      
      // 2. 모달을 먼저 열어서 기본 정보 표시
      openModal(contentData);

      // 3. 댓글 인사이트와 유사 컨텐츠 정보를 백그라운드에서 가져오기 (오류 발생 시 무시)
      try {
        const [commentInsight, similarContent] = await Promise.all([
          getCommentInsight(contentId),
          getSimilarContent(contentId)
        ]);
        
        // 댓글 인사이트와 유사 컨텐츠 데이터를 컨텐츠 데이터에 병합
        console.log('Comment Insight Data:', commentInsight);
        console.log('Similar Content Data:', similarContent);
        
        const enrichedContentData: ContentModalData = {
          ...contentData,
          aiAnalysis: {
            carrotFeedback: commentInsight.positiveComments || [],
            stickFeedback: commentInsight.negativeComments || [],
            sentimentFeedback: [commentInsight.summaryText || '인사이트가 준비중입니다...'],
            likeScore: commentInsight.likeScore || 0,
            sentimentDescription: commentInsight.summaryText || '인사이트가 준비중입니다...'
          },
          similarContent: similarContent.contents || []
        };
        
        console.log('Enriched Content Data:', enrichedContentData);

        // 업데이트된 데이터로 모달 다시 열기
        openModal(enrichedContentData);
      } catch (insightError) {
        // 댓글 인사이트나 유사 컨텐츠 오류는 무시하고 기본 데이터만 사용
        console.warn('추가 정보를 가져올 수 없습니다:', insightError);
      }

    } catch (error: any) {
      const errorMessage = error.message || '알 수 없는 오류가 발생했습니다.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [openModal, setLoading, setError]);

  return {
    // 상태
    isOpen: state.isOpen,
    data: state.data,
    isLoading: state.isLoading,
    error: state.error,
    
    // 액션
    openModal,
    closeModal,
    fetchContentDetail,
    setLoading,
    setError,
  };
};
