import { useState, useEffect } from 'react';
import { getChannelPosts } from '../api/channel';
import type { ChannelData, PlatformAccount } from '../types';

interface UseChannelDataReturn {
  channelsData: ChannelData[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export const useChannelData = (platformAccounts: PlatformAccount[]): UseChannelDataReturn => {
  const [channelsData, setChannelsData] = useState<ChannelData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      
      const channelsData = await Promise.all(
        platformAccounts.map(async (account) => {
          console.log(`📡 채널 ${account.platformAccountId} (${account.platformTypeId}) API 호출 시작`);
          
          try {
            // 컨텐츠만 실제 API에서 가져오기
            const postsResponse = await getChannelPosts(account.platformAccountId);
            console.log(`✅ 채널 ${account.platformAccountId} API 응답:`, postsResponse);

            // 최신 3개 컨텐츠만 가져오기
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

            return {
              platformType: account.platformTypeId,
              accountNickname: account.accountNickname,
              accountUrl: account.accountUrl,
              accountProfileImageUrl: account.accountProfileImageUrl,
              // 통계는 더미 데이터 사용
              stats: {
                totalViews: 15020,
                totalSubscribers: account.platformTypeId === 'YOUTUBE' ? 323 : undefined,
                totalFollowers: account.platformTypeId === 'INSTAGRAM' ? 323 : undefined,
                totalNeighbors: account.platformTypeId === 'NAVER' ? 323 : undefined,
                totalPosts: 12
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
                totalViews: 15020,
                totalSubscribers: account.platformTypeId === 'YOUTUBE' ? 323 : undefined,
                totalFollowers: account.platformTypeId === 'INSTAGRAM' ? 323 : undefined,
                totalNeighbors: account.platformTypeId === 'NAVER' ? 323 : undefined,
                totalPosts: 12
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

  return {
    channelsData,
    isLoading,
    error,
    refetch: fetchChannelsData
  };
};
