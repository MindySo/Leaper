import { useState } from 'react';
import { apiClient } from '../../api/client';

export interface SearchParams {
  keyword?: string;
  platform?: string;
  category?: string;
  contentType?: string;
  minFollowers?: number;
  maxFollowers?: number;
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

  const searchInfluencers = async (searchParams: SearchParams) => {
    setLoading(true);
    setHasSearched(true);
    setError(null);

    try {
      // localStorage에서 토큰 확인
      const token = localStorage.getItem('accessToken');
      if (!token) {
        throw new Error('로그인이 필요합니다. 토큰이 없습니다.');
      }

      console.log('검색 파라미터:', searchParams);

      // API 형식에 맞게 파라미터 변환 (빈 객체면 전체 조회)
      const apiParams = Object.keys(searchParams).length === 0 ? {} : {
        keyword: searchParams.keyword,
        platform: searchParams.platform,
        category: searchParams.category,
        contentType: searchParams.contentType,
        minFollowers: searchParams.minFollowers,
        maxFollowers: searchParams.maxFollowers
      };

      console.log('변환된 API 파라미터:', apiParams);

      // API 클라이언트의 인터셉터가 자동으로 토큰을 헤더에 추가함
      const response = await apiClient.post('/search', apiParams, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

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

      setInfluencers(uniqueInfluencers);
    } catch (err) {
      console.error('검색 실패:', err);
      setError(err instanceof Error ? err.message : '검색 중 오류가 발생했습니다.');
      setInfluencers([]);
    } finally {
      setLoading(false);
    }
  };

  const resetSearch = () => {
    setInfluencers([]);
    setHasSearched(false);
    setError(null);
  };

  return {
    influencers,
    loading,
    hasSearched,
    error,
    searchInfluencers,
    resetSearch
  };
}