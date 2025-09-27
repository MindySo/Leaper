import React from 'react';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import type { Message, ChatRoom, User } from '../../types/chat';

interface ChatRoomPanelProps {
  chatRoom: ChatRoom | null;
  messages: Message[];
  currentUser: User;
  onSendMessage: (content: string, messageType?: 'TEXT' | 'FILE') => void;
  onSendFile?: (file: File) => void;
  onLoadMore?: () => void;
  isLoadingMessages?: boolean;
  hasMoreMessages?: boolean;
  isAuthenticated?: boolean;
  isConnected?: boolean;
  isJoined?: boolean;
}

const ChatRoomPanel: React.FC<ChatRoomPanelProps> = ({
  chatRoom,
  messages,
  currentUser,
  onSendMessage,
  onSendFile,
  onLoadMore,
  isLoadingMessages,
  hasMoreMessages,
  isAuthenticated,
  isConnected,
  isJoined
}) => {
  if (!chatRoom) {
    return (
      <div className="empty-chat-room">
        <div className="empty-chat-content">
          <h3>채팅방을 선택하세요</h3>
          <p>왼쪽에서 채팅방을 선택하거나<br />새로운 채팅을 시작해보세요.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-room-panel">
      <ChatHeader
        partnerNickname={chatRoom.partnerNickname}
        partnerProfileImage={chatRoom.partnerProfileImage}
        isConnected={chatRoom.isConnected}
        userType={currentUser.role === 'INFLUENCER' ? 'influencer' : 'advertiser'}
        partnerId={chatRoom.partnerId}
      />

      <MessageList
        messages={messages}
        currentUserId={currentUser.id}
        currentUserRole={currentUser.role}
      />

      <MessageInput
        onSendMessage={onSendMessage}
        onSendFile={onSendFile}
      />
    </div>
  );
};

export default ChatRoomPanel;