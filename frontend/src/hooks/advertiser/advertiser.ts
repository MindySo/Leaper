import { useState } from "react";
import { loginAdvertiser } from "../../api/advertiser/advertiser";
import { getAdvertiserMe } from "../../api/advertiser/advertiserMe"; 
import type { AdvertiserLoginBody } from "../../types/advertiser/auth";
import { setHeaderInfo } from "../../utils/headerInfo";
 
export function useAdvertiserAuth() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (body: AdvertiserLoginBody) => {
    try {
  setLoading(true);
  setError(null);
  const data = await loginAdvertiser(body);
  localStorage.setItem("accessToken", data.accessToken);
  return data;
} catch (err: any) {
  setError(err?.message ?? "로그인 중 오류가 발생했습니다.");
  throw err;
} finally {
  setLoading(false);
}
  };

  return { login, loading, error };
}
