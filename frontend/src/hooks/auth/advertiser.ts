import { useState } from "react";
import { loginAdvertiser, signupAdvertiser } from "../../api/auth/advertiser/advertiser";
import { getAdvertiserMe } from "../../api/auth/advertiser/advertiserMe"; 
import type { AdvertiserLoginBody, AdvertiserSignupBody } from "../../types/auth";
import { setHeaderInfo } from "../../utils/headerInfo";

// 공통 로직: 토큰 저장, 내 정보 조회, 헤더 설정
const handleAuthSuccess = async () => {
  const me = await getAdvertiserMe();
  setHeaderInfo({
    role: "ADVERTISER",
    displayName: (me.brandName || me.companyName || "광고주").trim(),
    avatarUrl: me.companyProfileImageUrl || null,
  });
  return me;
};
 
export function useAdvertiserAuth() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (body: AdvertiserLoginBody) => {
    try {
      setLoading(true);
      setError(null);
      
      // 1. 로그인 API 호출
      const data = await loginAdvertiser(body);
      
      // 2. 토큰 저장
      localStorage.setItem("accessToken", data.accessToken);
      
      // 3. 공통 인증 후 처리
      const me = await handleAuthSuccess();
      
      return { ...data, me };
    } catch (err: any) {
      setError(err?.message ?? "로그인 중 오류가 발생했습니다.");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signup = async (body: AdvertiserSignupBody) => {
    try {
      setLoading(true);
      setError(null);
      
      // 1. 회원가입 API 호출
      const data = await signupAdvertiser(body);
      
      // 2. 토큰 저장
      if ("accessToken" in data && data.accessToken) {
        localStorage.setItem("accessToken", data.accessToken);
      }
      if ("refreshToken" in data && data.refreshToken) {
        localStorage.setItem("refreshToken", data.refreshToken);
      }
      
      // 3. 공통 인증 후 처리
      const me = await handleAuthSuccess();
      
      return { ...data, me };
    } catch (err: any) {
      setError(err?.message || "회원가입 중 오류가 발생했습니다.");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { login, signup, loading, error };
}
