import { useState, useEffect, useCallback } from 'react';
import { getTrendKeywords } from '../../api/trend';

interface UseTrendKeywordsReturn {
  keywords: string[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useTrendKeywords = (): UseTrendKeywordsReturn => {
  const [keywords, setKeywords] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTrendKeywords = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await getTrendKeywords();
      const keywordsData = response.data.keywords;
      
      setKeywords(keywordsData);
    } catch (err) {
      console.error('트렌드 키워드 조회 오류:', err);
      setError('트렌드 키워드를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrendKeywords();
  }, [fetchTrendKeywords]);

  return {
    keywords,
    isLoading,
    error,
    refetch: fetchTrendKeywords
  };
};
