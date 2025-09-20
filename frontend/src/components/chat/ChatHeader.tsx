import React from 'react';
import '../../styles/chat/ChatHeader.css';

interface ChatHeaderProps {
  partnerNickname: string;
  partnerProfileImage?: string;
  isConnected: boolean;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({
  partnerNickname,
  partnerProfileImage,
  isConnected
}) => {
  return (
    <div className="chat-header">
      <div className="chat-header-left">
        <div className="partner-info">
          <div className="partner-avatar">
            <img
              src={partnerProfileImage || '/default-avatar.png'}
              alt={partnerNickname}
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