import React, { useEffect, useState } from "react";
import "../../styles/features/Advertiser/AdvertiserLogin.css";
import { Input, Button } from "../common";
import { useAdvertiserAuth } from "../../hooks/advertiser/advertiser";
import { useNavigate } from "react-router-dom";
import { getAdvertiserMe } from "../../api/advertiser/advertiserMe";
import { setHeaderInfo } from "../../utils/headerInfo";

const AdvertiserLogin: React.FC = () => {
  const [loginId, setLoginId] = useState("");
  const [pw, setPw] = useState("");
  const [remember, setRemember] = useState(false);
  const { login, loading, error } = useAdvertiserAuth();
  const navigate = useNavigate();

  const canSubmit = loginId.trim().length > 0 && pw.length >= 8;

  useEffect(() => {
    const saved = localStorage.getItem("leaper.rememberLoginId");
    if (saved) {
      setLoginId(saved);
      setRemember(true);
    }
  }, []);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    try {
      const res = await login({ loginId, password: pw });
      if (res?.accessToken) {
        localStorage.setItem("accessToken", res.accessToken);
      }
      const me = await getAdvertiserMe();
      setHeaderInfo({
        role: "ADVERTISER",
        displayName: (me.brandName || me.companyName || "광고주").trim(),
        avatarUrl: me.companyProfileImageUrl,
      });
      if (remember) localStorage.setItem("leaper.rememberLoginId", loginId);
      else localStorage.removeItem("leaper.rememberLoginId");
      navigate("/advertiser");
    } catch (err) {
      console.error("로그인 실패:", err);
    }
  };

  return (
    <div className="adv-login">
      <div className="promotional-section">
        <div className="promotional-content">
          <div className="rocket-container">
            <div className="rocket">🔎</div>
          </div>
          <div className="promotional-text">
            <h2>광고주님! 인플루언서 찾기 힘드시죠?</h2>
            <h2>
              <span className="leaper-text">LEAPER</span>가 도와드릴게요
            </h2>
          </div>
        </div>
      </div>

      <div className="form-section">
        <div className="form-container">
          <h1 className="card-title">로그인</h1>
          <p className="card-sub">로그인 후 Leaper를 사용해보세요.</p>

          <form className="form" onSubmit={onSubmit}>
            {error && <div className="error-banner">{error}</div>}

            <label className="label" htmlFor="loginId">아이디</label>
            <Input
              id="loginId"
              type="text"
              placeholder="아이디"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              required
            />

            <label className="label" htmlFor="password">비밀번호</label>
            <Input
              id="password"
              type="password"
              placeholder="비밀번호"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              required
            />
            {pw !== "" && pw.length < 8 && (
              <span className="error-text">비밀번호는 8자 이상 입력하세요.</span>
            )}

            <div className="row between">
              <label className="remember">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                아이디 저장
              </label>
              <button type="button" className="link">
                비밀번호 찾기
              </button>
            </div>

            <Button type="submit" className="submit" disabled={!canSubmit || loading}>
              {loading ? "로그인 중..." : "로그인"}
            </Button>

            <div className="helper">
              아직 계정이 없으신가요?{" "}
              <button
                type="button"
                className="link"
                onClick={() => navigate("/advertiser/signup")}
              >
                가입하기
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdvertiserLogin;
