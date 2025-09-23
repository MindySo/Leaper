import { useState } from 'react';
import { connectChannel, registerPlatformAccounts, deletePlatformAccount } from '../../api/auth';
import type { 
  ConnectedChannels, 
  PlatformAccountRequest,
  ChannelAccount
} from '../../types/auth';
import type { CategoryId } from '../../types/category';

interface UseChannelConnectReturn {
  // 채널 연결 관련
  connectChannelHandler: (platform: string) => Promise<boolean>;
  
  // 채널 등록 관련
  registerChannels: (channels: ConnectedChannels) => Promise<boolean>;
  
  // 채널 해제 관련
  deleteChannelHandler: (accountId: number) => Promise<boolean>;
  
  // 상태 관리
  isLoading: boolean;
  error: string;
  connectedChannels: ConnectedChannels;
  
  // 유틸리티 함수
  clearError: () => void;
  setConnectedChannels: (channels: ConnectedChannels) => void;
}

export const useChannelConnect = (): UseChannelConnectReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [connectedChannels, setConnectedChannels] = useState<ConnectedChannels>({});

  const connectChannelHandler = async (platform: string): Promise<boolean> => {
    setIsLoading(true);
    setError('');

    try {
      const channelData = await connectChannel(platform);      
      console.log('채널 연결 성공:', channelData);
      
      // 응답 데이터에서 실제 채널 정보 추출
      const channelAccount: ChannelAccount = channelData.data;
      console.log('받은 채널 데이터:', channelAccount);
      
      // 플랫폼 타입에 따라 저장할 키 결정
      const platformKey = channelAccount.platformTypeId as keyof ConnectedChannels;
      
      // 채널 정보 저장
      const newConnectedChannels: ConnectedChannels = {
        ...connectedChannels,
        [platformKey]: [channelAccount]
      };
      setConnectedChannels(newConnectedChannels);
      
      console.log('채널 연결 완료:', channelAccount);
      return true;
    } catch (error: any) {
      console.error('채널 연결 오류:', error);
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          '채널 연결 중 오류가 발생했습니다.';
      
      setError(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };


  const registerChannels = async (channels: ConnectedChannels): Promise<boolean> => {
    setIsLoading(true);
    setError('');

    try {
      // ConnectedChannels를 PlatformAccountRequest[] 형태로 변환
      const platformAccounts: PlatformAccountRequest[] = [];
      
      // 모든 플랫폼의 채널들을 처리
      Object.values(channels).forEach((channelList) => {
        if (channelList && channelList.length > 0) {
          channelList.forEach((channel: ChannelAccount) => {
            platformAccounts.push({
              platformTypeId: channel.platformTypeId,
              accountNickname: channel.accountNickname,
              accountUrl: channel.accountUrl,
              accountProfileImageUrl: channel.accountProfileImageUrl,
              externalAccountId: channel.externalAccountId,
              categoryTypeId: channel.categoryTypeId || (10 as CategoryId) // 기본값: 기타
            });
          });
        }
      });
      
      // 서버에 등록
      if (platformAccounts.length > 0) {
        console.log('서버에 등록할 데이터:', platformAccounts);
        
        const response = await registerPlatformAccounts(platformAccounts);
        console.log('플랫폼 계정 등록 성공:', response.data);
        
        return true;
      }
      
      return false;
    } catch (error: any) {
      console.error('플랫폼 계정 등록 실패:', error);
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error ||
                          '채널 등록 중 오류가 발생했습니다.';
      
      setError(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // 채널 해제 핸들러
  const deleteChannelHandler = async (accountId: number): Promise<boolean> => {
    setIsLoading(true);
    setError('');

    try {
      console.log('계정 해제 시작:', accountId);
      
      const response = await deletePlatformAccount(accountId);
      console.log('계정 해제 성공:', response.data);
      
      return true;
    } catch (error: any) {
      console.error('계정 해제 실패:', error);
      
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error ||
                          '계정 해제 중 오류가 발생했습니다.';
      
      setError(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => {
    setError('');
  };

  return {
    connectChannelHandler,
    registerChannels,
    deleteChannelHandler,
    isLoading,
    error,
    connectedChannels,
    clearError,
    setConnectedChannels,
  };
};
