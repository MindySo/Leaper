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


      const res = await loginAdvertiser(body);

      if (res?.accessToken) {
        localStorage.setItem("accessToken", res.accessToken);
        if (res.refreshToken) localStorage.setItem("refreshToken", res.refreshToken);

        const me = await getAdvertiserMe(res.accessToken);


        setHeaderInfo({
          role: "ADVERTISER",
          displayName: me.brandName ?? me.companyName ?? "광고주",
          avatarUrl: me.companyProfileImageUrl ?? null,
        });
      }

      return res;
    } catch (err: any) {
      const msg =
        err?.response?.status === 401
          ? "아이디 또는 비밀번호가 올바르지 않습니다."
          : "로그인 중 오류가 발생했습니다.";
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { login, loading, error };
}
