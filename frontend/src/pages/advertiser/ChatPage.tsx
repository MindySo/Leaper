import React from 'react';
import AdvertiserLayout from '../../components/layout/AdvertiserLayout';
import AdvertiserChat from '../../components/chat/AdvertiserChat';
import '../../styles/pages/advertiser/ChatPage.css';

const ChatPage: React.FC = () => {
  return (
    <AdvertiserLayout>
      <div style={{
        display: 'flex',
        width: '100%',
        height: '100%',
        padding: '20px',
        overflow: 'hidden'
      }}>
        <AdvertiserChat />
      </div>
    </AdvertiserLayout>
  );
};

export default ChatPage;