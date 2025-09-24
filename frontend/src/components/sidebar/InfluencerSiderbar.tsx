import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './Sidebar.css';
import { useUserStore } from '../../store/userStore';

interface MenuItem {
  id: string;
  label: string;
  path: string;
  isActive?: boolean;
}

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { platformAccounts } = useUserStore();

  // 플랫폼 타입에 따른 한글 라벨 매핑
  const getPlatformLabel = (platformType: string) => {
    switch (platformType) {
      case 'INSTAGRAM': return '인스타그램';
      case 'YOUTUBE': return '유튜브';
      case 'NAVER': return '네이버블로그';
      default: return platformType;
    }
  };

  // 플랫폼 타입에 따른 경로 매핑
  const getPlatformPath = (platformType: string) => {
    switch (platformType) {
      case 'INSTAGRAM': return 'instagram';
      case 'YOUTUBE': return 'youtube';
      case 'NAVER': return 'blog'; // 네이버는 blog 경로 사용
      default: return platformType.toLowerCase();
    }
  };

  // 연결된 계정에 따라 동적으로 메뉴 생성
  const menuItems: MenuItem[] = [
    { id: 'dashboard', label: '종합대시보드', path: '/dashboard' },
    ...platformAccounts.map(account => ({
      id: getPlatformPath(account.platformTypeId),
      label: `${getPlatformLabel(account.platformTypeId)} 대시보드`,
      path: `/dashboard/${getPlatformPath(account.platformTypeId)}`
    })),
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
