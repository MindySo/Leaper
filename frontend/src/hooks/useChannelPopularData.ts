import { useState, useEffect } from 'react';
import { getDailyMyPopularContent } from '../api/channel/channel';
import type { PlatformAccount, PopularContent } from '../types';

interface UseChannelPopularDataReturn {
  popularContents: Record<string, PopularContent[]>;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  getPopularContentByPlatform: (platformType: string) => PopularContent[];
}

export const useChannelPopularData = (platformAccounts: PlatformAccount[]): UseChannelPopularDataReturn => {
  const [popularContents, setPopularContents] = useState<Record<string, PopularContent[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPopularData = async () => {
    if (!platformAccounts || platformAccounts.length === 0) {
      setPopularContents({});
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // 각 플랫폼 계정별로 인기 콘텐츠 데이터 가져오기
      const popularDataPromises = platformAccounts.map(async (account) => {
        try {
          const popularResponse = await getDailyMyPopularContent(account.platformAccountId);
          
          if (popularResponse.status === 'SUCCESS') {
            return {
              platformType: account.platformTypeId,
              data: popularResponse.data.popularContents
            };
          }
          return {
            platformType: account.platformTypeId,
            data: []
          };
        } catch (error) {
          console.error(`❌ ${account.platformTypeId} 인기 콘텐츠 조회 오류:`, error);
          return {
            platformType: account.platformTypeId,
            data: []
          };
        }
      });

      const popularDataResults = await Promise.all(popularDataPromises);
      
      // 결과를 Record 형태로 변환
      const popularContentsMap: Record<string, PopularContent[]> = {};
      popularDataResults.forEach(({ platformType, data }) => {
        popularContentsMap[platformType] = data;
      });

      setPopularContents(popularContentsMap);
    } catch (err) {
      console.error('인기 콘텐츠 데이터 조회 오류:', err);
      setError('인기 콘텐츠 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPopularData();
  }, [platformAccounts]);

  // 플랫폼별 인기 콘텐츠 데이터 반환 함수
  const getPopularContentByPlatform = (platformType: string): PopularContent[] => {
    return popularContents[platformType] || [];
  };

  return {
    popularContents,
    isLoading,
    error,
    refetch: fetchPopularData,
    getPopularContentByPlatform
  };
};
