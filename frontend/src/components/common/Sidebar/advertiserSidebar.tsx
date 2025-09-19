import React from "react";
import { NavLink } from "react-router-dom";
import "../../../styles/sidebar/AdvertiserSidebar.css";

type MenuItem = { id: string; label: string; path: string };

const ALLOWED_MENU: MenuItem[] = [
  { id: "search", label: "검색 대시보드", path: "/influencer/search" },
  { id: "chat", label: "채팅", path: "/influencer/chat" },
];

const AdvertiserSidebar: React.FC = () => {
  return (
    <aside className="sidebar" aria-label="광고주 사이드바">
      <div className="sidebar-menu">
        <div className="menu-title">메뉴</div>
        <nav className="menu-items">
          {ALLOWED_MENU.map((item) => (
            <NavLink
              key={item.id}
              to={item.path}
              className={({ isActive }) =>
                `menu-item ${isActive ? "active" : ""}`
              }
            >
              <span className="menu-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  );
};

export default AdvertiserSidebar;
