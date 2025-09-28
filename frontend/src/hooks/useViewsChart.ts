import { useState, useEffect } from 'react';
import { getAccountViewsChart, getInfluencerViewsChart } from '../api/channel/channel';
import type { AccountViewsData } from '../types/dashboard';

interface UseViewsChartReturn {
  monthlyViewsData: AccountViewsData[];
  dailyViewsData: AccountViewsData[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

interface UseViewsChartOptions {
  platformAccountId?: number;
  autoFetch?: boolean;
}

export const useViewsChart = (options: UseViewsChartOptions = {}): UseViewsChartReturn => {
  const { platformAccountId, autoFetch = true } = options;
  
  const [monthlyViewsData, setMonthlyViewsData] = useState<AccountViewsData[]>([]);
  const [dailyViewsData, setDailyViewsData] = useState<AccountViewsData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchViewsData = async () => {
    if (!platformAccountId) {
      setError('플랫폼 계정 ID가 필요합니다.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await getAccountViewsChart(platformAccountId);
      
      if (response.status === 'SUCCESS' && response.data) {
        setMonthlyViewsData(response.data.monthlyAccountViews || []);
        setDailyViewsData(response.data.dailyAccountViews || []);
      } else {
        console.error('조회수 차트 데이터 조회 실패:', response);
        setError('조회수 차트 데이터를 불러오는데 실패했습니다.');
        setMonthlyViewsData([]);
        setDailyViewsData([]);
      }
    } catch (err) {
      console.error('조회수 차트 API 오류:', err);
      setError('조회수 차트 데이터를 불러오는데 실패했습니다.');
      setMonthlyViewsData([]);
      setDailyViewsData([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (autoFetch && platformAccountId) {
      fetchViewsData();
    }
  }, [platformAccountId, autoFetch]);

  // 디버깅용 로그
  console.log('useViewsChart - returning:', { monthlyViewsData, isLoading, error });

  return {
    monthlyViewsData,
    dailyViewsData,
    isLoading,
    error,
    refetch: fetchViewsData
  };
};

// 종합 조회수 차트를 위한 훅 (향후 확장용)
interface UseCombinedViewsChartReturn {
  combinedViewsData: Record<string, AccountViewsData[]>;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

interface UseCombinedViewsChartOptions {
  platformAccountIds?: number[];
  autoFetch?: boolean;
}

export const useCombinedViewsChart = (options: UseCombinedViewsChartOptions = {}): UseCombinedViewsChartReturn => {
  const { platformAccountIds = [], autoFetch = true } = options;
  
  const [combinedViewsData, setCombinedViewsData] = useState<Record<string, AccountViewsData[]>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCombinedViewsData = async () => {
    if (!platformAccountIds || platformAccountIds.length === 0) {
      setError('플랫폼 계정 ID가 필요합니다.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // 모든 플랫폼의 조회수 데이터를 병렬로 가져오기
      const viewsPromises = platformAccountIds.map(async (accountId) => {
        try {
          const response = await getAccountViewsChart(accountId);
          return {
            accountId,
            data: response.status === 'SUCCESS' ? response.data : null
          };
        } catch (error) {
          console.error(`❌ 계정 ${accountId} 조회수 데이터 조회 오류:`, error);
          return {
            accountId,
            data: null
          };
        }
      });

      const viewsResults = await Promise.all(viewsPromises);
      
      // 결과를 Record 형태로 변환
      const combinedData: Record<string, AccountViewsData[]> = {};
      viewsResults.forEach(({ accountId, data }) => {
        if (data) {
          combinedData[accountId.toString()] = data.monthlyAccountViews || [];
        }
      });

      setCombinedViewsData(combinedData);
    } catch (err) {
      console.error('종합 조회수 차트 데이터 조회 오류:', err);
      setError('종합 조회수 차트 데이터를 불러오는데 실패했습니다.');
      setCombinedViewsData({});
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (autoFetch && platformAccountIds && platformAccountIds.length > 0) {
      fetchCombinedViewsData();
    }
  }, [platformAccountIds, autoFetch]);

  return {
    combinedViewsData,
    isLoading,
    error,
    refetch: fetchCombinedViewsData
  };
};

// 인플루언서 종합 조회수 차트를 위한 훅
interface UseInfluencerViewsChartReturn {
  monthlyViewsData: AccountViewsData[];
  dailyViewsData: AccountViewsData[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

interface UseInfluencerViewsChartOptions {
  influencerId?: number;
  autoFetch?: boolean;
}

export const useInfluencerViewsChart = (options: UseInfluencerViewsChartOptions = {}): UseInfluencerViewsChartReturn => {
  const { influencerId, autoFetch = true } = options;
  
  const [monthlyViewsData, setMonthlyViewsData] = useState<AccountViewsData[]>([]);
  const [dailyViewsData, setDailyViewsData] = useState<AccountViewsData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchInfluencerViewsData = async () => {
    if (!influencerId) {
      setError('인플루언서 ID가 필요합니다.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const response = await getInfluencerViewsChart(influencerId);
      
      if (response.status === 'SUCCESS' && response.data) {
        setMonthlyViewsData(response.data.monthlyAccountViews || []);
        setDailyViewsData(response.data.dailyAccountViews || []);
      } else {
        console.error('인플루언서 조회수 차트 데이터 조회 실패:', response);
        setError('조회수 차트 데이터를 불러오는데 실패했습니다.');
        setMonthlyViewsData([]);
        setDailyViewsData([]);
      }
    } catch (err) {
      console.error('인플루언서 조회수 차트 API 오류:', err);
      setError('조회수 차트 데이터를 불러오는데 실패했습니다.');
      setMonthlyViewsData([]);
      setDailyViewsData([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (autoFetch && influencerId) {
      fetchInfluencerViewsData();
    }
  }, [influencerId, autoFetch]);

  return {
    monthlyViewsData,
    dailyViewsData,
    isLoading,
    error,
    refetch: fetchInfluencerViewsData
  };
};
