import React, { useState, useEffect } from "react";
import "../../styles/header/header.css";
import { getHeaderInfo, clearHeaderInfo, getUserRole } from "../../utils/headerInfo";
import { useUserStore } from "../../store/userStore";
import { useNavigate } from "react-router-dom";
import type { InfluencerInfo } from "../../types/auth";

const InfluencerHeader: React.FC = () => {
  const [info, setInfo] = useState(() => getHeaderInfo());
  const { userInfo } = useUserStore();
  const isLoggedIn = !!info;
  const navigate = useNavigate();

  // 타입 가드: InfluencerInfo 타입인지 확인
  const isInfluencerInfo = (user: any): user is InfluencerInfo => {
    return user && 'nickname' in user;
  };

  const influencerInfo = isInfluencerInfo(userInfo) ? userInfo : null;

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
    navigate("/");
  };

  return (
    <header className="header">
      <div className="header-left">
        <span className="logo" onClick={() => navigate("/")}>LEAPER</span>
      </div>

      <div className="header-right">
        <div className="user-profile" onClick={() => navigate("/dashboard")}>
          <img
            src={influencerInfo?.influencerProfileImageUrl ?? "/images/avatar.png"}
            alt={influencerInfo?.nickname ?? "사용자 아바타"}
            className="avatar"
          />
          <span className="username">{influencerInfo?.nickname ?? "게스트"}</span>
        </div>
        {influencerInfo && (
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

export default InfluencerHeader;
