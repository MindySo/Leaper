import React from 'react';
import AdvertiserLayout from '../../components/layout/AdvertiserLayout';
import AdvertiserChat from '../../components/chat/AdvertiserChat';
import '../../styles/pages/advertiser/ChatPage.css';

const ChatPage: React.FC = () => {
  return (
    <AdvertiserLayout>
      <div style={{
        display: 'flex',
        width: 'calc(100vw - 250px)', // 사이드바 너비 제외
        height: 'calc(100vh - 80px)', // 헤더만 제외
        margin: '-20px', // 레이아웃 패딩 제거
        overflow: 'hidden'
      }}>
        <AdvertiserChat />
      </div>
    </AdvertiserLayout>
  );
};

export default ChatPage;