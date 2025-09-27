import React, { useState } from 'react';
import ProfileHoverCard from './ProfileHoverCard';
import '../../styles/chat/ChatHeader.css';

interface ChatHeaderProps {
  partnerNickname: string;
  partnerProfileImage?: string;
  isConnected: boolean;
  userType?: 'influencer' | 'advertiser';
  partnerId?: number;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  partnerNickname,
  partnerProfileImage,
  isConnected,
  userType = 'influencer',
  partnerId
}) => {
  const [showHoverCard, setShowHoverCard] = useState(false);
  return (
    <div className="chat-header">
      <div className="chat-header-left">
        <div className="partner-info">
          <div
            className="partner-avatar-container"
            onMouseEnter={() => setShowHoverCard(true)}
            onMouseLeave={() => setShowHoverCard(false)}
            style={{ position: 'relative' }}
          >
            {partnerProfileImage ? (
              <img
                src={partnerProfileImage}
                alt={partnerNickname}
                className="partner-avatar"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.style.display = 'none';
                  const fallback = target.nextSibling as HTMLDivElement;
                  if (fallback) fallback.style.display = 'flex';
                }}
              />
            ) : null}
            <div
              className="partner-avatar"
              style={{ display: partnerProfileImage ? 'none' : 'flex' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
              </svg>
            </div>

            <ProfileHoverCard
              partnerNickname={partnerNickname}
              partnerProfileImage={partnerProfileImage}
              userType={userType}
              partnerId={partnerId}
              isVisible={showHoverCard}
            />
          </div>
          <div className="partner-details">
            <h3 className="partner-name">{partnerNickname}</h3>
            <span className={`connection-status ${isConnected ? 'online' : 'offline'}`}>
              {isConnected ? '접속중' : '오프라인'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatHeader;