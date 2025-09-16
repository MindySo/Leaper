import { useState } from 'react';
import type { InfluencerSignupRequest } from '../../types/auth';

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

  const signup = async (signupData: InfluencerSignupRequest, registrationToken: string): Promise<boolean> => {
    setIsLoading(true);
    setError('');

    try {
      // 임시로 성공 처리 (테스트용)
      console.log('회원가입 데이터:', signupData);
      console.log('등록 토큰:', registrationToken);
      
      // 1초 후 성공 처리
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // 테스트용 토큰과 influencerId 저장
      localStorage.setItem('accessToken', 'test_access_token_123');
      localStorage.setItem('influencerId', '1');
      
      return true;
      
      // 실제 API 호출 (나중에 주석 해제)
      // const response = await signupInfluencer(signupData, registrationToken);
      // 
      // if (response.status === 200 || response.status === 201) {
      //   // API 응답 데이터 처리
      //   const responseData = response.data as InfluencerSignupResponse;
      //   
      //   if (responseData.status === 'SUCCESS') {
      //     // 토큰과 influencerId를 localStorage에 저장
      //     localStorage.setItem('accessToken', responseData.data.accessToken);
      //     localStorage.setItem('influencerId', responseData.data.influencerId.toString());
      //     
      //     return true;
      //   } else {
      //     setError('회원가입 중 오류가 발생했습니다.');
      //     return false;
      //   }
      // } else {
      //   setError('회원가입 중 오류가 발생했습니다.');
      //   return false;
      // }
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
      // 테스트용: 0.5초 후 성공 처리
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // 테스트용: "admin", "test"는 중복으로 처리
      if (nickname.toLowerCase() === 'admin' || nickname.toLowerCase() === 'test') {
        setNicknameError('닉네임이 이미 존재합니다.');
        setIsNicknameAvailable(false);
        return false;
      } else {
        setIsNicknameAvailable(true);
        return true;
      }
      
      // 실제 API 호출 (나중에 주석 해제)
      // const response = await checkNicknameAvailability(nickname);
      // 
      // if (response.status === 200) {
      //   // 응답 데이터 확인
      //   if (response.data.status === 'SUCCESS') {
      //     // 닉네임 사용 가능
      //     setIsNicknameAvailable(true);
      //     return true;
      //   } else if (response.data.status === 'ERROR') {
      //     // 닉네임 중복
      //     setNicknameError(response.data.message || '닉네임이 이미 존재합니다.');
      //     setIsNicknameAvailable(false);
      //     return false;
      //   }
      // }
      // 
      // // 예상치 못한 응답
      // setNicknameError('닉네임 확인 중 오류가 발생했습니다.');
      // setIsNicknameAvailable(null);
      // return false;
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
    
    // 로그인 관련 (향후 확장용)
    // login,
    // logout,
    // isAuthenticated,
    // user,
  };
};
