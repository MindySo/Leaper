import React from "react";
import "../../../styles/header/header.css";
import { useHeaderInfo } from "../../../hooks/useHeaderInfo";
import { clearHeaderInfo } from "../../../utils/headerInfo";
import { useNavigate } from "react-router-dom";

const Header: React.FC = () => {
  const info = useHeaderInfo();
  const isLoggedIn = !!info;
  const navigate = useNavigate();

  const handleLogout = () => {
    clearHeaderInfo();
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    navigate("/advertiser/login");
  };

  return (
    <header className="header">

      <div className="header-left">
        <span className="logo" onClick={() => navigate("/")}>LEAPER</span>
      </div>


      <div className="user-profile">
        {info?.avatarUrl ? (
        <img
          src={info?.avatarUrl ?? "/images/avatar.png"}
          alt={info?.displayName ?? "사용자 아바타"}
          className="avatar"
        />) : null}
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
