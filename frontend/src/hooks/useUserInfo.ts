import { useCallback } from 'react';
import { useUserStore } from '../store/userStore';
import { getInfluencerInfo } from '../api/user/influencerMe';
import { getPlatformAccounts } from '../api/user/platformAccount';

export const useUserInfo = () => {
  const { userInfo, platformAccounts, isLoading, error, setUserInfo, setPlatformAccounts, setError, shouldSync } = useUserStore();

  const fetchUserInfo = useCallback(async (forceRefresh = false) => {
    // 이미 사용자 정보가 있고, 동기화가 필요하지 않으면 API 호출 건너뛰기 (강제 새로고침이 아닌 경우)
    if (userInfo && !shouldSync() && !forceRefresh) {
      return;
    }

    useUserStore.setState({ isLoading: true, error: null });
    
    try {
      // 사용자 정보와 플랫폼 계정 정보를 병렬로 가져오기
      const [userResponse, platformResponse] = await Promise.all([
        getInfluencerInfo(),
        getPlatformAccounts()
      ]);
      
      if (userResponse.data.status === 'SUCCESS') {
        setUserInfo(userResponse.data.data);
      } else {
        setError('사용자 정보를 불러오는데 실패했습니다.');
      }

      if (platformResponse.data.status === 'SUCCESS') {
        setPlatformAccounts(platformResponse.data.data);
      } else {
      }

      useUserStore.setState({ isLoading: false, error: null });
    } catch (error: any) {
      console.error('사용자 정보 조회 오류:', error);
      setError('사용자 정보를 불러오는데 실패했습니다.');
      useUserStore.setState({ isLoading: false });
    }
  }, [userInfo, setUserInfo, setPlatformAccounts, setError, shouldSync]);

  return {
    userInfo,
    platformAccounts,
    isLoading,
    error,
    fetchUserInfo,
  };
};
