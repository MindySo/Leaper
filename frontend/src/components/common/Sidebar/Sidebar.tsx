import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './Sidebar.css';

interface MenuItem {
  id: string;
  label: string;
  path: string;
  isActive?: boolean;
}

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const menuItems: MenuItem[] = [
    { id: 'dashboard', label: '종합대시보드', path: '/dashboard' },
    { id: 'instagram', label: '인스타대시보드', path: '/dashboard/instagram' },
    { id: 'youtube', label: '유튜브대시보드', path: '/dashboard/youtube' },
    { id: 'blog', label: '블로그대시보드', path: '/dashboard/blog' },
    { id: 'chat', label: '채팅', path: '/dashboard/chat' },
  ];

  // 현재 경로에 따라 활성 메뉴 결정
  const getActiveItem = () => {
    const currentPath = location.pathname;
    const activeItem = menuItems.find(item => item.path === currentPath);
    return activeItem ? activeItem.id : 'dashboard';
  };

  const handleMenuClick = (item: MenuItem) => {
    navigate(item.path);
  };

  return (
    <div className="sidebar">
      {/* 메뉴 섹션 */}
      <div className="sidebar-menu">
        <div className="menu-title">메뉴</div>
        <nav className="menu-items">
          {menuItems.map((item) => (
            <div
              key={item.id}
              className={`menu-item ${getActiveItem() === item.id ? 'active' : ''}`}
              onClick={() => handleMenuClick(item)}
            >
              <span className="menu-label">{item.label}</span>
            </div>
          ))}
        </nav>
      </div>
    </div>
  );
};

export default Sidebar;
