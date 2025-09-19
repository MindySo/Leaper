import React from 'react';
import Header from '../../components/common/Header/Header';
import Sidebar from '../../components/common/Sidebar/advertiserSidebar';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#f5f5f5',
      fontFamily: 'Arial, sans-serif'
    }}>
      <Header />
      <div style={{
        display: 'flex',
        paddingTop: '80px' // 헤더 높이만큼 패딩
      }}>
        <Sidebar />
        <div style={{
          flex: 1,
          marginLeft: '250px', // 사이드바 너비만큼 마진
          padding: '20px',
          minHeight: 'calc(100vh - 80px)' // 헤더 높이만큼 빼기
        }}>
          {children}
        </div>
      </div>
    </div>
  );
};

export default DashboardLayout;
