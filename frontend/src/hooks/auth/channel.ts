import { useState } from 'react';
import { connectChannel } from '../../api/auth';
import type { 
  ConnectedChannels, 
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
      
      // 서버에서 받은 데이터 구조에 맞게 처리
      const actualData = channelData.data;
      console.log('실제 데이터:', actualData);
      
      // OAuth 성공 후 실제 채널 정보가 있는지 확인
      const channelDataForPlatform = actualData[platform as keyof typeof actualData];
      console.log(`${platform} 플랫폼 데이터:`, channelDataForPlatform);
      
      // OAuth는 성공했지만 채널 정보가 없는 경우 (externalAccountId만 있는 경우)
      if (!channelDataForPlatform && actualData.externalAccountId) {
        console.log('OAuth 성공, externalAccountId 저장:', actualData.externalAccountId);
        
        // externalAccountId(Google 계정 이메일)를 기반으로 채널 정보 생성
        const emailAccount = actualData.externalAccountId.split('@')[0];
        const tempChannelData = {
          accountNickname: emailAccount || 'Google 계정',
          accountUrl: `https://www.youtube.com/channel/${actualData.externalAccountId}`,
          accountProfileImageUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(emailAccount)}&background=random`
        };
        
        // externalAccountId와 임시 채널 정보 저장
        const newConnectedChannels: ConnectedChannels = {
          ...connectedChannels,
          [platform]: [tempChannelData],
          externalAccountId: actualData.externalAccountId
        };
        setConnectedChannels(newConnectedChannels);
        
        console.log('임시 채널 정보로 연결 완료:', tempChannelData);
        return true;
      }
      
      if (!channelDataForPlatform || channelDataForPlatform.length === 0) {
        setError('연결된 채널이 없습니다.');
        return false;
      }
      
      // 채널이 1개인 경우 바로 연결
      if (channelDataForPlatform.length === 1) {
        const newConnectedChannels: ConnectedChannels = {
          ...connectedChannels,
          [platform]: channelDataForPlatform,
          externalAccountId: actualData.externalAccountId
        };
        setConnectedChannels(newConnectedChannels);
        return true;
      }
      
      // 채널이 여러 개인 경우 선택 모달 표시
      // externalAccountId를 상태에 저장해두기
      setConnectedChannels(prev => ({
        ...prev,
        externalAccountId: actualData.externalAccountId
      }));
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
      
      // YouTube 채널 처리 (google-connect 키로 저장됨)
      if (channels['google-connect'] && channels['google-connect'].length > 0) {
        const selectedChannel = channels['google-connect'][0];
        if (selectedChannel.accountNickname || selectedChannel.accountUrl) {
          platformAccounts.push({
            platformTypeId: 'YOUTUBE',
            accountNickname: selectedChannel.accountNickname || '',
            accountUrl: selectedChannel.accountUrl || '',
            accountProfileImageUrl: selectedChannel.accountProfileImageUrl || '',
            externalAccountId: channels.externalAccountId || ''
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
            externalAccountId: channels.externalAccountId || ''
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
            externalAccountId: channels.externalAccountId || ''
          });
        }
      }
      
      // 서버에 등록 (백엔드 엔드포인트 준비 전까지 임시로 성공 처리)
      if (platformAccounts.length > 0) {
        console.log('서버에 등록할 데이터:', platformAccounts);
        console.log('백엔드 엔드포인트 준비 전까지 임시로 성공 처리');
        
        // TODO: 백엔드 엔드포인트 준비되면 아래 주석 해제
        // const response = await registerPlatformAccounts(platformAccounts);
        // console.log('플랫폼 계정 등록 성공:', response.data);
        
        return true;
      }
      
      return false;
    } catch (error: any) {
      console.error('플랫폼 계정 등록 실패:', error);
      
      // 백엔드 엔드포인트 준비 전까지는 에러를 무시하고 성공 처리
      console.log('백엔드 엔드포인트 준비 전까지 임시로 성공 처리');
      return true;
      
      // TODO: 백엔드 엔드포인트 준비되면 아래 주석 해제
      // const errorMessage = error.response?.data?.message || 
      //                     error.response?.data?.error || 
      //                     '채널 등록 중 오류가 발생했습니다.';
      // 
      // setError(errorMessage);
      // return false;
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
      externalAccountId: connectedChannels.externalAccountId || '' // 기존 externalAccountId 유지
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
