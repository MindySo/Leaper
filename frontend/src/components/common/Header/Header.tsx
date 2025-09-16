import React from "react";
import "../../../styles/header/header.css";
import { useHeaderInfo } from "../../../hooks/useHeaderInfo";
import { clearHeaderInfo, getUserRole } from "../../../utils/headerInfo";
import { useNavigate } from "react-router-dom";

const Header: React.FC = () => {
  const info = useHeaderInfo();
  const isLoggedIn = !!info;
  const navigate = useNavigate();

  const handleLogout = () => {
    const role = getUserRole();
    clearHeaderInfo();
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
          src={info?.avatarUrl ?? "/images/avatar.png"}
          alt={info?.displayName ?? "사용자 아바타"}
          className="avatar"
        />
        <span className="username">{info?.displayName ?? "게스트"}</span>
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
