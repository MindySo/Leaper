import { useState, useCallback } from 'react';
import type { InfluencerSignupRequest } from '../../types/auth';
import { signupInfluencer, checkNicknameAvailability } from '../../api';
import { updateInfluencer, type UpdateInfluencerRequest } from '../../api/auth/influencer/influencer';
import { useUserInfo } from '../useUserInfo';

interface UseInfluencerAuthReturn {
  // 회원가입 관련
  signup: (data: InfluencerSignupRequest, registrationToken: string) => Promise<boolean>;
  checkNickname: (nickname: string) => Promise<boolean>;
  isLoading: boolean;
  error: string;
  clearMessages: () => void;
  setError: (message: string) => void;
  
  // 닉네임 중복 확인 관련
  isCheckingNickname: boolean;
  nicknameError: string;
  isNicknameAvailable: boolean | null;
  clearNicknameMessages: () => void;
  
  // 인플루언서 정보 수정 관련
  updateProfile: (data: UpdateInfluencerRequest) => Promise<boolean>;
  isUpdating: boolean;
  updateError: string;
  clearUpdateMessages: () => void;
  
  // 로그인 관련 (향후 확장용)
  // login: (credentials: LoginCredentials) => Promise<boolean>;
  // logout: () => void;
  // isAuthenticated: boolean;
  // user: User | null;
}

export const useInfluencerAuth = (): UseInfluencerAuthReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  
  // 닉네임 중복 확인 관련 상태
  const [isCheckingNickname, setIsCheckingNickname] = useState(false);
  const [nicknameError, setNicknameError] = useState<string>('');
  const [isNicknameAvailable, setIsNicknameAvailable] = useState<boolean | null>(null);
  
  // 인플루언서 정보 수정 관련 상태
  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState<string>('');
  
  // useUserInfo 훅 사용
  const { fetchUserInfo } = useUserInfo();

  const signup = async (signupData: InfluencerSignupRequest, registrationToken: string): Promise<boolean> => {
    setIsLoading(true);
    setError('');

    try {
      
      // return true;
      
      // 실제 API 호출 (나중에 주석 해제)
      const response = await signupInfluencer(signupData, registrationToken);

      console.log(response)
      
      if (response.status === 200 || response.status === 201) {
        // API 응답 데이터 처리
        const responseData = response.data ;
        
        if (responseData.status === 'SUCCESS') {
          // 토큰과 influencerId를 localStorage에 저장
          localStorage.setItem('accessToken', responseData.data.accessToken);
          localStorage.setItem('influencerId', responseData.data.influencerId.toString());
          
          return true;
        } else {
          setError('회원가입 중 오류가 발생했습니다.');
          return false;
        }
      } else {
        setError('회원가입 중 오류가 발생했습니다.');
        return false;
      }
    } catch (error: any) {
      console.error('회원가입 오류:', error);
      
      // 서버에서 오는 에러 메시지 처리
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          '회원가입 중 오류가 발생했습니다.';
      
      setError(errorMessage);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const checkNickname = async (nickname: string): Promise<boolean> => {
    if (!nickname.trim()) {
      setNicknameError('닉네임을 입력해주세요.');
      setIsNicknameAvailable(null);
      return false;
    }

    setIsCheckingNickname(true);
    setNicknameError('');
    setIsNicknameAvailable(null);

    try {
     
      const response = await checkNicknameAvailability(nickname);
      
      if (response.status === 200) {
        // 응답 데이터 확인
        if (response.data.status === 'SUCCESS') {
          // 닉네임 사용 가능
          setIsNicknameAvailable(true);
          return true;
        } else if (response.data.status === 'ERROR') {
          // 닉네임 중복
          setNicknameError(response.data.message || '닉네임이 이미 존재합니다.');
          setIsNicknameAvailable(false);
          return false;
        }
      }
      
      // 예상치 못한 응답
      setNicknameError('닉네임 확인 중 오류가 발생했습니다.');
      setIsNicknameAvailable(null);
      return false;
    } catch (error: any) {
      console.error('닉네임 확인 오류:', error);
      
      // 네트워크 에러 등
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error || 
                          '닉네임 확인 중 오류가 발생했습니다.';
      
      setNicknameError(errorMessage);
      setIsNicknameAvailable(null);
      return false;
    } finally {
      setIsCheckingNickname(false);
    }
  };

  const clearMessages = () => {
    setError('');
  };

  const clearNicknameMessages = () => {
    setNicknameError('');
    setIsNicknameAvailable(null);
  };

  // 인플루언서 정보 수정 함수
  const updateProfile = useCallback(async (data: UpdateInfluencerRequest): Promise<boolean> => {
    setIsUpdating(true);
    setUpdateError('');

    try {
      const response = await updateInfluencer(data);
      
      if (response.status === 'SUCCESS') {
        // 사용자 정보 강제 새로고침
        console.log('프로필 수정 성공, 사용자 정보 새로고침 중...');
        await fetchUserInfo(true);
        console.log('사용자 정보 새로고침 완료');
        return true;
      } else {
        setUpdateError('프로필 수정에 실패했습니다.');
        return false;
      }
    } catch (err: any) {
      console.error('프로필 수정 오류:', err);
      setUpdateError(err.response?.data?.message || '프로필 수정 중 오류가 발생했습니다.');
      return false;
    } finally {
      setIsUpdating(false);
    }
  }, [fetchUserInfo]);

  const clearUpdateMessages = () => {
    setUpdateError('');
  };

  return {
    // 회원가입 관련
    signup,
    checkNickname,
    isLoading,
    error,
    clearMessages,
    setError,
    
    // 닉네임 중복 확인 관련
    isCheckingNickname,
    nicknameError,
    isNicknameAvailable,
    clearNicknameMessages,
    
    // 인플루언서 정보 수정 관련
    updateProfile,
    isUpdating,
    updateError,
    clearUpdateMessages,
    
    // 로그인 관련 (향후 확장용)
    // login,
    // logout,
    // isAuthenticated,
    // user,
  };
};
