import React from "react";
import "../../../styles/header/header.css";

const Header: React.FC = () => {
  return (
    <header className="header">
      <div className="header-left">
        <span className="logo">LEAPER</span>
      </div>

        <div className="user-profile">
          <img
            src="/images/avatar.png" 
            alt="사용자 아바타"
            className="avatar"
          />
          <span className="username">왕왕</span>
        </div>

      <div className="header-right">
        <button className="notification-btn">
          <span className="notification-icon">🔔</span>
          <span className="badge">1</span>
        </button>

      </div>
    </header>
  );
};

export default Header;
