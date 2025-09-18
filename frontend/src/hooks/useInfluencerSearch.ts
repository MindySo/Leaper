import { useState, useEffect } from 'react';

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
      // TODO: 실제 accessToken 가져오기
      const accessToken = 'your-access-token';

      const response = await fetch('/api/v1/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify(searchParams)
      });

      if (!response.ok) {
        throw new Error('검색 요청이 실패했습니다.');
      }

      const data: SearchResponse = await response.json();
      setInfluencers(data.data.influencers);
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