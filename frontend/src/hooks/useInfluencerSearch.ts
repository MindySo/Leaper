import { useState, useEffect } from 'react';
import { apiClient } from '../api/client';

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
      // localStorage에 토큰 저장 (API 클라이언트 인터셉터에서 자동으로 추가됨)
      const token = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIiwibG9naW5JZCI6InRlc3RAdGVzdC5jb20iLCJzY29wZSI6IlJPTEVfQURWRVJUSVNFUiIsImlzcyI6ImxlYXBlci1hcHAiLCJleHAiOjE3NTgxOTk3MzksInRva2VuVHlwZSI6IkFDQ0VTUyIsImlhdCI6MTc1ODE5MjUzOX0.gQVbcOKEiirAX4zEFqZ8cHEBEjpBemZS678DhuayYG4';
      localStorage.setItem('accessToken', token);

      console.log('토큰 확인:', token);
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

      const response = await apiClient.post('/search', apiParams, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      const data: SearchResponse = response.data;
      console.log('API 응답 데이터:', data);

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