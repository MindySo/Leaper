import React, { useState, useEffect } from "react";
import "../../styles/header/header.css";
import { getHeaderInfo, clearHeaderInfo, getUserRole } from "../../utils/headerInfo";
import { useUserStore } from "../../store/userStore";
import { useNavigate } from "react-router-dom";

const Header: React.FC = () => {
  const [info, setInfo] = useState(() => getHeaderInfo());
  const { userInfo } = useUserStore();
  const isLoggedIn = !!info;
  const navigate = useNavigate();

  // 페이지 이동 시 헤더 정보 새로고침
  useEffect(() => {
    setInfo(getHeaderInfo());
  }, [navigate]);

  const { clearUserInfo } = useUserStore();
  
  const handleLogout = () => {
    const role = getUserRole();
    clearHeaderInfo();
    clearUserInfo();
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    if (role === "INFLUENCER") navigate("/influencer/login");
    else navigate("/advertiser/login");
  };

  return (
    <header className="header">
      <div className="header-left">
        <span className="logo" onClick={() => navigate("/")}>LEAPER</span>
      </div>

      <div className="user-profile">
        <img
          src={userInfo?.influencerProfileImageUrl ?? "/images/avatar.png"}
          alt={userInfo?.nickname ?? "사용자 아바타"}
          className="avatar"
        />
        <span className="username">{userInfo?.nickname ?? "게스트"}</span>
        {isLoggedIn && (
          <button className="logout-btn" onClick={handleLogout}>
            로그아웃
          </button>
        )}
      </div>

      <div className="header-right">
        <button className="notification-btn" onClick={() => navigate("/notifications")}>
          <span className="notification-icon">🔔</span>
          <span className="badge">0</span>
        </button>
      </div>
    </header>
  );
};

export default Header;
