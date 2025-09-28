import { useState } from 'react';
import { apiClient } from '../../api/client';

export interface SearchParams {
  keyword?: string;
  platform?: string;
  category?: string;
  contentType?: string;
  minFollowers?: number;
  maxFollowers?: number;
  limit?: number;
  offset?: number;
}

export interface InfluencerData {
  influencerId: number;
  influencerProfileImageUrl: string;
  nickname: string;
  platformAccounts: Array<{
    platformAccountId: number;
    platformTypeId: 'INSTAGRAM' | 'YOUTUBE' | 'NAVER_BLOG';
    accountProfileImageUrl: string;
    accountNickname: string;
    accountURL: string;
    totalFollowers: number;
    categoryName: string;
  }>;
}

interface SearchResponse {
  status: string;
  data: {
    influencers: InfluencerData[];
  };
}

export function useInfluencerSearch() {
  const [influencers, setInfluencers] = useState<InfluencerData[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [lastSearchParams, setLastSearchParams] = useState<SearchParams | null>(null);

  const searchInfluencers = async (searchParams: SearchParams, append = false) => {
    setLoading(true);
    setHasSearched(true);
    setError(null);

    if (!append) {
      setInfluencers([]); // 새로운 검색 시 즉시 목록 초기화
      setLastSearchParams(searchParams);
    }

    try {
      // localStorage에서 토큰 확인
      const token = localStorage.getItem('accessToken');
      if (!token) {
        throw new Error('로그인이 필요합니다. 토큰이 없습니다.');
      }

      console.log('검색 파라미터:', searchParams);

      // API 형식에 맞게 파라미터 변환 (undefined 값 제거)
      const apiParams: Record<string, any> = {};

      if (searchParams.keyword) apiParams.keyword = searchParams.keyword;
      if (searchParams.platform) apiParams.platform = searchParams.platform;
      if (searchParams.category) apiParams.category = searchParams.category;
      if (searchParams.contentType) apiParams.contentType = searchParams.contentType;
      if (searchParams.minFollowers) apiParams.minFollowers = searchParams.minFollowers;
      if (searchParams.maxFollowers) apiParams.maxFollowers = searchParams.maxFollowers;
      if (searchParams.limit) apiParams.limit = searchParams.limit;
      if (searchParams.offset) apiParams.offset = searchParams.offset;

      console.log('변환된 API 파라미터:', apiParams);

      // API 클라이언트의 인터셉터가 자동으로 토큰을 헤더에 추가함
      const response = await apiClient.post('/search', apiParams);

      const data: SearchResponse = response.data;
      console.log('API 응답 데이터:', data);
      console.log('인플루언서 데이터:', data.data.influencers.map(inf => ({
        id: inf.influencerId,
        nickname: inf.nickname,
        profileImage: inf.influencerProfileImageUrl
      })));

      // 중복된 인플루언서 제거 및 플랫폼 계정 중복 제거
      const uniqueInfluencers = data.data.influencers
        .filter((influencer, index, self) =>
          index === self.findIndex(inf => inf.influencerId === influencer.influencerId)
        )
        .map(influencer => ({
          ...influencer,
          platformAccounts: influencer.platformAccounts.filter((account, index, self) =>
            index === self.findIndex(acc => acc.platformAccountId === account.platformAccountId)
          )
        }));

      // 중복 제거 로그
      if (data.data.influencers.length !== uniqueInfluencers.length) {
        console.log(`인플루언서 중복 제거: ${data.data.influencers.length} → ${uniqueInfluencers.length}`);
      }

      if (append) {
        setInfluencers(prev => [...prev, ...uniqueInfluencers]);
      } else {
        setInfluencers(uniqueInfluencers);
      }

      // 더 로드할 수 있는지 확인 (받은 결과가 요청한 limit보다 적으면 더 없음)
      const limit = searchParams.limit || 50;
      setHasMore(uniqueInfluencers.length >= limit);
    } catch (err) {
      console.error('검색 실패:', err);
      setError(err instanceof Error ? err.message : '검색 중 오류가 발생했습니다.');
      setInfluencers([]);
    } finally {
      setLoading(false);
    }
  };

  const loadMore = async () => {
    if (!lastSearchParams || !hasMore || loading) return;

    const currentOffset = influencers.length;
    const loadMoreParams = {
      ...lastSearchParams,
      offset: currentOffset
    };

    await searchInfluencers(loadMoreParams, true);
  };

  const resetSearch = () => {
    setInfluencers([]);
    setHasSearched(false);
    setError(null);
    setHasMore(false);
    setLastSearchParams(null);
  };

  return {
    influencers,
    loading,
    hasSearched,
    error,
    hasMore,
    searchInfluencers,
    loadMore,
    resetSearch
  };
}