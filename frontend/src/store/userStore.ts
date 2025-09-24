import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { InfluencerInfo, PlatformAccount } from '../types/auth';
import type { AdvertiserMe } from '../types/auth/advertiser';

interface UserState {
  // 상태
  userInfo: InfluencerInfo | AdvertiserMe | null;
  platformAccounts: PlatformAccount[];
  isLoading: boolean;
  error: string | null;
  lastSync: number | null; // 마지막 동기화 시간

  // 액션
  setUserInfo: (userInfo: InfluencerInfo | AdvertiserMe | null) => void;
  setPlatformAccounts: (accounts: PlatformAccount[]) => void;
  clearUserInfo: () => void;
  setError: (error: string | null) => void;
  setLoading: (isLoading: boolean) => void;
  setLastSync: (timestamp: number) => void;
  shouldSync: () => boolean; // 동기화가 필요한지 확인
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      // 초기 상태
      userInfo: null,
      platformAccounts: [],
      isLoading: false,
      error: null,
      lastSync: null,
      
      // 사용자 정보 설정
      setUserInfo: (userInfo) => set({ 
        userInfo,
        lastSync: Date.now() // 사용자 정보 설정 시 동기화 시간 업데이트
      }),
      
      // 플랫폼 계정 설정
      setPlatformAccounts: (platformAccounts) => set({ platformAccounts }),
      
      // 사용자 정보 초기화
      clearUserInfo: () => set({ 
        userInfo: null,
        platformAccounts: [],
        error: null,
        lastSync: null
      }),
      
      // 에러 설정
      setError: (error) => set({ error }),
      
      // 로딩 상태 설정
      setLoading: (isLoading) => set({ isLoading }),
      
      // 마지막 동기화 시간 설정
      setLastSync: (timestamp) => set({ lastSync: timestamp }),
      
      // 동기화가 필요한지 확인 (24시간마다)
      shouldSync: () => {
        const { lastSync } = get();
        if (!lastSync) return true;
        
        const now = Date.now();
        const oneDay = 24 * 60 * 60 * 1000; // 24시간
        return now - lastSync > oneDay;
      },
    }),
    {
      name: 'user-storage', // localStorage 키
      partialize: (state) => ({ 
        userInfo: state.userInfo,
        platformAccounts: state.platformAccounts,
        lastSync: state.lastSync
      }), // userInfo, platformAccounts, lastSync를 localStorage에 저장
    }
  )
);
