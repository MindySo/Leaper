import React, { useState } from 'react';
import ChatListPanel from './ChatListPanel';
import ChatRoomPanel from './ChatRoomPanel';
import '../../styles/chat/ChatContainer.css';
import type { Message, ChatRoom, User } from '../../types/chat';

// 가짜 데이터
const mockUser: User = {
  id: 1,
  role: 'ADVERTISER',
  nickname: '광고주123',
  profileImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face'
};

const mockChatRoom: ChatRoom = {
  id: 1,
  partnerId: 2,
  partnerNickname: '인플루언서456',
  partnerProfileImage: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=100&h=100&fit=crop&crop=face',
  isConnected: true
};

const mockMessages: Message[] = [
  {
    id: 1,
    senderId: 2,
    userRole: 'INFLUENCER',
    content: '안녕하세요! 광고 제안 관련해서 연락드렸습니다.',
    messageType: 'TEXT',
    createdAt: '2025-09-20T10:30:00',
    isMyMessage: false
  },
  {
    id: 2,
    senderId: 1,
    userRole: 'ADVERTISER',
    content: '네 안녕하세요! 어떤 종류의 광고를 원하시나요?',
    messageType: 'TEXT',
    createdAt: '2025-09-20T10:32:00',
    isMyMessage: true
  },
  {
    id: 3,
    senderId: 2,
    userRole: 'INFLUENCER',
    content: '인스타그램 피드 광고를 생각하고 있어요. 제품은 화장품입니다.',
    messageType: 'TEXT',
    createdAt: '2025-09-20T10:35:00',
    isMyMessage: false
  },
  {
    id: 4,
    senderId: 1,
    userRole: 'ADVERTISER',
    content: '좋네요! 조건에 대해 자세히 이야기해볼까요?',
    messageType: 'TEXT',
    createdAt: '2025-09-20T10:37:00',
    isMyMessage: true
  }
];

const ChatContainer: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>(mockMessages);
  const [currentUser] = useState<User>(mockUser);
  const [chatRoom] = useState<ChatRoom>(mockChatRoom);
  const [selectedChatRoomId, setSelectedChatRoomId] = useState<string>('1');

  const handleSendMessage = (content: string, messageType: 'TEXT' | 'FILE' = 'TEXT') => {
    const newMessage: Message = {
      id: messages.length + 1,
      senderId: currentUser.id,
      userRole: currentUser.role,
      content,
      messageType,
      createdAt: new Date().toISOString(),
      isMyMessage: true
    };

    setMessages(prev => [...prev, newMessage]);
    console.log('메시지 전송:', newMessage);
  };

  const handleChatRoomSelect = (chatRoomId: string) => {
    setSelectedChatRoomId(chatRoomId);
    console.log('채팅방 선택:', chatRoomId);
  };

  return (
    <div className="chat-layout">
      <ChatListPanel
        selectedChatRoomId={selectedChatRoomId}
        onChatRoomSelect={handleChatRoomSelect}
        chatRooms={[]} // 기본값, 실제로는 props로 받거나 API에서 불러옴
      />

      <ChatRoomPanel
        chatRoom={selectedChatRoomId ? chatRoom : null}
        messages={messages}
        currentUser={currentUser}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
};

export default ChatContainer;