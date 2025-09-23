import React from 'react';
import '../../styles/chat/ChatListPanel.css';

interface ChatRoom {
  id: string;
  partnerName: string;
  partnerAvatar?: string;
  lastMessage?: string;
  lastMessageTime: string;
  unreadCount: number;
  isOnline: boolean;
}

interface ChatListPanelProps {
  chatRooms: ChatRoom[];
  selectedChatRoomId?: string;
  onChatRoomSelect: (chatRoomId: string) => void;
}


const ChatListPanel: React.FC<ChatListPanelProps> = ({
  chatRooms,
  selectedChatRoomId,
  onChatRoomSelect
}) => {
  // 시간 포맷 함수
  const formatTime = (timeString: string) => {
    if (!timeString) return '';

    try {
      const date = new Date(timeString);
      const now = new Date();
      const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

      if (diffInHours < 24) {
        // 24시간 이내: 시:분 형태
        return date.toLocaleTimeString('ko-KR', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        });
      } else if (diffInHours < 24 * 7) {
        // 1주일 이내: 요일
        return date.toLocaleDateString('ko-KR', { weekday: 'short' });
      } else {
        // 그 이상: 월/일
        return date.toLocaleDateString('ko-KR', {
          month: 'numeric',
          day: 'numeric'
        });
      }
    } catch {
      return '';
    }
  };
  return (
    <div className="chat-list-panel">
      <div className="chat-list-header">
        <h2 className="chat-list-title">채팅</h2>
      </div>

      <div className="chat-list">
        {chatRooms.map((chatRoom) => (
          <div
            key={chatRoom.id}
            className={`chat-list-item ${selectedChatRoomId === chatRoom.id ? 'selected' : ''}`}
            onClick={() => onChatRoomSelect(chatRoom.id)}
          >
            <div className="chat-avatar-container">
              {chatRoom.partnerAvatar ? (
                <img
                  src={chatRoom.partnerAvatar}
                  alt={chatRoom.partnerName}
                  className="chat-avatar"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const fallback = target.nextSibling as HTMLDivElement;
                    if (fallback) fallback.style.display = 'flex';
                  }}
                />
              ) : null}
              <div
                className="chat-avatar"
                style={{ display: chatRoom.partnerAvatar ? 'none' : 'flex' }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                </svg>
              </div>
              {chatRoom.isOnline && <div className="online-indicator" />}
            </div>

            <div className="chat-content">
              <span className="chat-name">{chatRoom.partnerName}</span>
              <span className="chat-time">{formatTime(chatRoom.lastMessageTime)}</span>
            </div>
          </div>
        ))}
      </div>

      {chatRooms.length === 0 && (
        <div className="empty-chat-list">
          <p>아직 채팅방이 없습니다.</p>
          <p>인플루언서를 검색해서 연결해보세요!</p>
        </div>
      )}
    </div>
  );
};

export default ChatListPanel;