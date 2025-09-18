import { useState } from 'react';
import { connectChannel, registerPlatformAccounts } from '../../api/auth';
import type { 
  ConnectedChannels, 
  ChannelConnectResponse, 
  PlatformAccountRequest,
  ChannelAccount
} from '../../types/auth';

interface UseChannelConnectReturn {
  // 채널 연결 관련
  connectChannelHandler: (platform: string) => Promise<boolean>;
  
  // 채널 등록 관련
  registerChannels: (channels: ConnectedChannels) => Promise<boolean>;
  
  // 상태 관리
  isLoading: boolean;
  error: string;
  connectedChannels: ConnectedChannels;
  
  // 채널 선택 관련
  showChannelSelection: boolean;
  availableChannels: ChannelAccount[];
  currentPlatform: string;
  selectChannel: (channel: ChannelAccount) => void;
  closeChannelSelection: () => void;
  
  // 유틸리티 함수
  clearError: () => void;
  setConnectedChannels: (channels: ConnectedChannels) => void;
}

export const useChannelConnect = (): UseChannelConnectReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [connectedChannels, setConnectedChannels] = useState<ConnectedChannels>({});
  
  // 채널 선택 관련 상태
  const [showChannelSelection, setShowChannelSelection] = useState(false);
  const [availableChannels, setAvailableChannels] = useState<ChannelAccount[]>([]);
  const [currentPlatform, setCurrentPlatform] = useState<string>('');

  const connectChannelHandler = async (platform: string): Promise<boolean> => {
    setIsLoading(true);
    setError('');

    try {
      const channelData = await connectChannel(platform);      
      console.log('채널 연결 성공:', channelData);
      
      // ChannelConnectResponse를 ConnectedChannels 형태로 변환
      const channelDataForPlatform = channelData[platform as keyof ChannelConnectResponse];

      // const channelDataForPlatform = channelData[platform as keyof ChannelConnectResponse];
      console.log('key of 뭐시기 다음: ' + channelDataForPlatform)
      
      if (!channelDataForPlatform || channelDataForPlatform.length === 0) {
        setError('연결된 채널이 없습니다.');
        return false;
      }
      
      // 채널이 1개인 경우 바로 연결
      if (channelDataForPlatform.length === 1) {
        const newConnectedChannels: ConnectedChannels = {
          ...connectedChannels,
          [platform]: channelDataForPlatform,
          externalAccountId: channelData.externalAccountId
        };
        setConnectedChannels(newConnectedChannels);
        return true;
      }
      
      // 채널이 여러 개인 경우 선택 모달 표시
      setAvailableChannels(channelDataForPlatform);
      setCurrentPlatform(platform);
      setShowChannelSelection(true);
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
      
      // YouTube 채널 처리 (사용자가 선택한 채널)
      if (channels.YOUTUBE && channels.YOUTUBE.length > 0) {
        const selectedChannel = channels.YOUTUBE[0];
        if (selectedChannel.accountNickname || selectedChannel.accountUrl) {
          platformAccounts.push({
            platformTypeId: 'YOUTUBE',
            accountNickname: selectedChannel.accountNickname || '',
            accountUrl: selectedChannel.accountUrl || '',
            accountProfileImageUrl: selectedChannel.accountProfileImageUrl || '',
            externalAccountId: channels.externalAccountId
          });
        }
      }
      
      // Instagram 채널 처리 (사용자가 선택한 채널)
      if (channels.INSTAGRAM && channels.INSTAGRAM.length > 0) {
        const selectedChannel = channels.INSTAGRAM[0];
        if (selectedChannel.accountNickname || selectedChannel.accountUrl) {
          platformAccounts.push({
            platformTypeId: 'INSTAGRAM',
            accountNickname: selectedChannel.accountNickname || '',
            accountUrl: selectedChannel.accountUrl || '',
            accountProfileImageUrl: selectedChannel.accountProfileImageUrl || '',
            externalAccountId: channels.externalAccountId
          });
        }
      }
      
      // Naver 채널 처리 (사용자가 선택한 채널)
      if (channels.NAVER && channels.NAVER.length > 0) {
        const selectedChannel = channels.NAVER[0];
        if (selectedChannel.accountNickname || selectedChannel.accountUrl) {
          platformAccounts.push({
            platformTypeId: 'NAVER',
            accountNickname: selectedChannel.accountNickname || '',
            accountUrl: selectedChannel.accountUrl || '',
            accountProfileImageUrl: selectedChannel.accountProfileImageUrl || '',
            externalAccountId: channels.externalAccountId
          });
        }
      }
      
      // 서버에 등록
      if (platformAccounts.length > 0) {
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

  const clearError = () => {
    setError('');
  };

  // 채널 선택 함수
  const selectChannel = (selectedChannel: ChannelAccount) => {
    const newConnectedChannels: ConnectedChannels = {
      ...connectedChannels,
      [currentPlatform]: [selectedChannel], // 선택된 채널만 저장
      externalAccountId: connectedChannels.externalAccountId // 기존 externalAccountId 유지
    };
    setConnectedChannels(newConnectedChannels);
    setShowChannelSelection(false);
  };

  // 채널 선택 모달 닫기
  const closeChannelSelection = () => {
    setShowChannelSelection(false);
    setAvailableChannels([]);
    setCurrentPlatform('');
  };

  return {
    connectChannelHandler,
    registerChannels,
    isLoading,
    error,
    connectedChannels,
    showChannelSelection,
    availableChannels,
    currentPlatform,
    selectChannel,
    closeChannelSelection,
    clearError,
    setConnectedChannels,
  };
};
