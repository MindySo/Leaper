import React from 'react';
import type { ChannelAccount } from '../../../types/auth';

interface ChannelSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (selectedChannel: ChannelAccount) => void;
  channels: ChannelAccount[];
  platform: string;
}

const ChannelSelectionModal: React.FC<ChannelSelectionModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  channels,
  platform
}) => {
  if (!isOpen) return null;

  const handleChannelSelect = (channel: ChannelAccount) => {
    onSelect(channel);
    onClose();
  };

  const getPlatformDisplayName = (platform: string) => {
    switch (platform) {
      case 'YOUTUBE': return '유튜브';
      case 'INSTAGRAM': return '인스타그램';
      case 'NAVER': return '네이버';
      default: return platform;
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content channel-selection-modal">
        <div className="modal-header">
          <h2>{getPlatformDisplayName(platform)} 채널 선택</h2>
          <p>연결할 채널을 선택해주세요</p>
        </div>

        <div className="channel-list">
          {channels.map((channel, index) => (
            <div 
              key={index} 
              className="channel-item selectable"
              onClick={() => handleChannelSelect(channel)}
            >
              <div className="channel-info">
                <div className="channel-avatar">
                  {channel.accountProfileImageUrl ? (
                    <img 
                      src={channel.accountProfileImageUrl} 
                      alt="채널 프로필"
                      className="profile-image"
                    />
                  ) : (
                    <div className="default-avatar">
                      {channel.accountNickname?.charAt(0) || '?'}
                    </div>
                  )}
                </div>
                <div className="channel-details">
                  <div className="channel-name">
                    {channel.accountNickname || '이름 없음'}
                  </div>
                  <div className="channel-url">
                    {channel.accountUrl || 'URL 없음'}
                  </div>
                </div>
              </div>
              <div className="select-indicator">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                </svg>
              </div>
            </div>
          ))}
        </div>

        <div className="modal-footer">
          <button 
            className="cancel-button"
            onClick={onClose}
          >
            취소
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChannelSelectionModal;
