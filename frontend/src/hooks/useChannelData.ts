import { useState, useEffect } from 'react';
import { getChannelPosts, getDailyAccountInsight } from '../api/channel';
import { getDailyMyPopularContent } from '../api/channel/channel';
import type { ChannelData, PlatformAccount, Post, PopularContent } from '../types';

interface UseChannelDataReturn {
  channelsData: ChannelData[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  getPostsByPlatform: (platformType: string) => Post[];
  getPopularContentByPlatform: (platformType: string) => PopularContent[];
}

export const useChannelData = (platformAccounts: PlatformAccount[]): UseChannelDataReturn => {
  const [channelsData, setChannelsData] = useState<ChannelData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [allPosts, setAllPosts] = useState<Record<string, Post[]>>({});
  const [popularContents, setPopularContents] = useState<Record<string, PopularContent[]>>({});

  const fetchChannelsData = async () => {
    if (!platformAccounts || platformAccounts.length === 0) {
      setChannelsData([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      console.log('🔍 연결된 계정 목록:', platformAccounts);
      
      // influencerId 가져오기
      const influencerId = localStorage.getItem('influencerId');
      if (!influencerId) {
        throw new Error('인플루언서 ID가 없습니다.');
      }

      // 일일 계정 인사이트 데이터 가져오기
      const insightResponse = await getDailyAccountInsight(parseInt(influencerId));
      const insightData = insightResponse.data;
      
      console.log('📊 인사이트 데이터:', insightData);
      
      const channelsData = await Promise.all(
        platformAccounts.map(async (account) => {
          console.log(`📡 채널 ${account.platformAccountId} (${account.platformTypeId}) API 호출 시작`);
          
          try {
            // 컨텐츠 API 호출
            const postsResponse = await getChannelPosts(account.platformAccountId);
            console.log(`✅ 채널 ${account.platformAccountId} API 응답:`, postsResponse);

            // 모든 posts 데이터 저장 (모든 플랫폼)
            const platformPosts = postsResponse.data.contents.map((content) => ({
              contentId: content.contentId,
              contentType: content.contentType,
              title: content.title,
              description: content.description,
              thumbnailUrl: content.thumbnailUrl,
              contentUrl: content.contentUrl,
              durationSeconds: content.durationSeconds,
              publishedAt: content.publishedAt,
              tags: content.tags
            }));
            
            setAllPosts(prev => ({
              ...prev,
              [account.platformTypeId]: platformPosts
            }));
            console.log(`📝 ${account.platformTypeId} 모든 게시물:`, platformPosts);

            // 인기 컨텐츠 데이터 가져오기
            const popularResponse = await getDailyMyPopularContent(account.platformAccountId);
            console.log(`📈 ${account.platformTypeId} 인기 컨텐츠:`, popularResponse);
            
            if (popularResponse.status === 'SUCCESS') {
              setPopularContents(prev => ({
                ...prev,
                [account.platformTypeId]: popularResponse.data.popularContents
              }));
            }

            // 프론트엔드에서 최신 3개만 가져오기
            const recentPosts = postsResponse.data.contents.slice(0, 3).map((content) => ({
              contentId: content.contentId,
              contentType: content.contentType,
              title: content.title,
              description: content.description,
              thumbnailUrl: content.thumbnailUrl,
              contentUrl: content.contentUrl,
              durationSeconds: content.durationSeconds,
              publishedAt: content.publishedAt,
              tags: content.tags
            }));

            console.log(`📝 채널 ${account.platformAccountId} 처리된 게시물:`, recentPosts);

            // 해당 계정의 인사이트 데이터 찾기
            const accountInsight = insightData.find(
              (insight: any) => insight.platformAccountId === account.platformAccountId
            );

            console.log(`📈 계정 ${account.platformAccountId} 인사이트:`, accountInsight);

            return {
              platformType: account.platformTypeId,
              accountNickname: account.accountNickname,
              accountUrl: account.accountUrl,
              accountProfileImageUrl: account.accountProfileImageUrl,
              // 실제 API 데이터 사용
              stats: {
                totalViews: accountInsight?.totalViews || 0,
                totalSubscribers: accountInsight?.platformTypeId === 'YOUTUBE' ? accountInsight?.totalFollowers : undefined,
                totalFollowers: accountInsight?.platformTypeId === 'INSTAGRAM' ? accountInsight?.totalFollowers : undefined,
                totalNeighbors: accountInsight?.platformTypeId === 'NAVER' ? accountInsight?.totalFollowers : undefined,
                totalPosts: accountInsight?.totalContents || 0,
                likeScore: accountInsight?.likeScore || 0
              },
              recentPosts
            };
          } catch (error) {
            console.error(`❌ 채널 ${account.platformAccountId} 컨텐츠 조회 오류:`, error);
            // 에러 발생 시 기본값 반환
            return {
              platformType: account.platformTypeId,
              accountNickname: account.accountNickname,
              accountUrl: account.accountUrl,
              accountProfileImageUrl: account.accountProfileImageUrl,
              stats: {
                totalViews: 0,
                totalSubscribers: undefined,
                totalFollowers: undefined,
                totalNeighbors: undefined,
                totalPosts: 0,
                likeScore: 0
              },
              recentPosts: []
            };
          }
        })
      );

      console.log('🎯 최종 채널 데이터:', channelsData);
      setChannelsData(channelsData);
    } catch (err) {
      console.error('채널 데이터 조회 오류:', err);
      setError('채널 데이터를 불러오는데 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChannelsData();
  }, [platformAccounts]);

  // 플랫폼별 posts 데이터 반환 함수
  const getPostsByPlatform = (platformType: string): Post[] => {
    return allPosts[platformType] || [];
  };

  // 플랫폼별 인기 컨텐츠 데이터 반환 함수
  const getPopularContentByPlatform = (platformType: string): PopularContent[] => {
    return popularContents[platformType] || [];
  };

  return {
    channelsData,
    isLoading,
    error,
    refetch: fetchChannelsData,
    getPostsByPlatform,
    getPopularContentByPlatform
  };
};
