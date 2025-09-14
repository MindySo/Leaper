import { useState } from "react";
import { loginAdvertiser } from "../../api/advertiser/advertiser";
import type { AdvertiserLoginBody } from "../../api/advertiser/advertiser";

export function useAdvertiserAuth() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (body: AdvertiserLoginBody) => {
    try {
      setLoading(true);
      setError(null);

      const res = await loginAdvertiser(body);

      if (res?.accessToken) {
        localStorage.setItem("accessToken", res.accessToken);
        if (res.refreshToken) localStorage.setItem("refreshToken", res.refreshToken);
      }

      return res;
    } catch (err: any) {
      const msg =
        err?.response?.status === 401
          ? "이메일 또는 비밀번호가 올바르지 않습니다."
          : "로그인 중 오류가 발생했습니다.";
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { login, loading, error };
}