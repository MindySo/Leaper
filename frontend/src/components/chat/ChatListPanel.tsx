import React from 'react';
import '../../styles/chat/ChatListPanel.css';

interface ChatRoom {
  id: string;
  partnerName: string;
  partnerAvatar?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  isOnline: boolean;
}

interface ChatListPanelProps {
  chatRooms: ChatRoom[];
  selectedChatRoomId?: string;
  onChatRoomSelect: (chatRoomId: string) => void;
}

// 가짜 데이터
const mockChatRooms: ChatRoom[] = [
  {
    id: '1',
    partnerName: '인플루언서456',
    partnerAvatar: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=100&h=100&fit=crop&crop=face',
    lastMessage: '네 안녕하세요! 어떤 종류의 광고를 원하시나요?',
    lastMessageTime: '14:32',
    unreadCount: 2,
    isOnline: true
  },
  {
    id: '2',
    partnerName: '뷰티크리에이터',
    partnerAvatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=face',
    lastMessage: '화장품 광고 제안서를 보내드렸습니다.',
    lastMessageTime: '어제',
    unreadCount: 0,
    isOnline: false
  },
  {
    id: '3',
    partnerName: '푸드블로거',
    partnerAvatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
    lastMessage: '레스토랑 협업 관련해서 문의드립니다.',
    lastMessageTime: '2일 전',
    unreadCount: 1,
    isOnline: true
  }
];

const ChatListPanel: React.FC<ChatListPanelProps> = ({
  chatRooms = mockChatRooms,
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
                <span className="chat-last-message">{chatRoom.lastMessage}</span>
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