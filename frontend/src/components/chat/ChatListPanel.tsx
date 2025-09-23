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
  return (
    <div className="chat-list-panel">
      <div className="chat-list-header">
        <h2 className="chat-list-title">채팅</h2>
        <div className="chat-list-actions">
          <button className="new-chat-btn">+</button>
        </div>
      </div>

      <div className="chat-list-search">
        <input
          type="text"
          placeholder="채팅방 검색..."
          className="chat-search-input"
        />
      </div>

      <div className="chat-list">
        {chatRooms.map((chatRoom) => (
          <div
            key={chatRoom.id}
            className={`chat-list-item ${selectedChatRoomId === chatRoom.id ? 'selected' : ''}`}
            onClick={() => onChatRoomSelect(chatRoom.id)}
          >
            <div className="chat-avatar-container">
              <img
                src={chatRoom.partnerAvatar || '/default-avatar.png'}
                alt={chatRoom.partnerName}
                className="chat-avatar"
              />
              {chatRoom.isOnline && <div className="online-indicator" />}
            </div>

            <div className="chat-content">
              <div className="chat-header">
                <span className="chat-name">{chatRoom.partnerName}</span>
                <span className="chat-time">{chatRoom.lastMessageTime}</span>
              </div>
              <div className="chat-preview">
                <span className="chat-last-message">{chatRoom.lastMessage || '메시지가 없습니다'}</span>
                {chatRoom.unreadCount > 0 && (
                  <span className="unread-badge">{chatRoom.unreadCount}</span>
                )}
              </div>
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