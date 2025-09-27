import React, { useState, useEffect } from "react";
import "../../styles/header/header.css";
import { getHeaderInfo, clearHeaderInfo, getUserRole } from "../../utils/headerInfo";
import { useUserStore } from "../../store/userStore";
import { useNavigate } from "react-router-dom";
import type { AdvertiserMe } from "../../types/auth/advertiser";

const AdvertiserHeader: React.FC = () => {
  const [info, setInfo] = useState(() => getHeaderInfo());
  const { userInfo } = useUserStore();
  const isLoggedIn = !!info;
  const navigate = useNavigate();

  // 타입 가드: AdvertiserMe 타입인지 확인
  const isAdvertiserMe = (user: any): user is AdvertiserMe => {
    return user && 'brandName' in user;
  };

  const advertiserInfo = isAdvertiserMe(userInfo) ? userInfo : null;

  // 페이지 이동 시 헤더 정보 새로고침
  useEffect(() => {
    setInfo(getHeaderInfo());
  }, [navigate]);

  const { clearUserInfo } = useUserStore();


  const handleLogout = () => {
    clearHeaderInfo();
    clearUserInfo();
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    navigate("/advertiser/login");
  };

  return (
    <header className="header">
      <div className="header-left">
        <span className="logo" onClick={() => navigate("/influencer/search")}>LEAPER</span>
      </div>

      <div className="header-right">
        <div className="user-profile" onClick={() => navigate("/influencer/search")}>
          <div className="avatar-container">
            {advertiserInfo?.companyProfileImageUrl ? (
              <img
                src={advertiserInfo.companyProfileImageUrl}
                alt={advertiserInfo?.brandName ?? "사용자 아바타"}
                className="avatar"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  const fallback = target.nextSibling as HTMLDivElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
            ) : null}
            <div
              className="avatar default-avatar"
              style={{ display: advertiserInfo?.companyProfileImageUrl ? 'none' : 'flex' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>
          </div>
          <span className="username">{advertiserInfo?.brandName ?? "게스트"}</span>
        </div>
        {advertiserInfo && (
          <button className="logout-btn" onClick={handleLogout} title="로그아웃">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M16 17v-3H9v-4h7V7l5 5-5 5M14 2a2 2 0 0 1 2 2v2h-2V4H4v16h10v-2h2v2a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10z"/>
            </svg>
          </button>
        )}
      </div>

    </header>
  );
};

export default AdvertiserHeader;