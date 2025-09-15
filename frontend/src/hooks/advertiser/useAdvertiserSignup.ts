import { useState } from "react";
import { signupAdvertiser } from "../../api/advertiser/advertiser";
import type { AdvertiserSignupBody, AdvertiserSignupData } from "../../types/advertiser/auth";


export function useAdvertiserSignup() {
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const signup = async (body: AdvertiserSignupBody): Promise<AdvertiserSignupData> => {
    try {
      setLoading(true);
      setError(null);
      const res = await signupAdvertiser(body);
      return res;
    } catch (err: any) {
      setError(err?.message || "회원가입 중 오류가 발생했습니다.");
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { signup, loading, error };
}