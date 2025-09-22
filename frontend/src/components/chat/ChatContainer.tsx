import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import ChatListPanel from './ChatListPanel';
import ChatRoomPanel from './ChatRoomPanel';
import { useChat } from '../../hooks/useChat';
import '../../styles/chat/ChatContainer.css';
import type { Message, ChatRoom, User } from '../../types/chat';
import type { ChatMessage } from '../../types/websocket';

interface ChatContainerProps {
  userId?: number;
  userRole?: 'INFLUENCER' | 'ADVERTISER';
  userEmail?: string;
}

const ChatContainer: React.FC<ChatContainerProps> = ({
  userId = 1,
  userRole = 'ADVERTISER',
  userEmail = 'test@example.com'
}) => {
  const location = useLocation();
  const [selectedChatRoomId, setSelectedChatRoomId] = useState<string>('');
  const [partnerId, setPartnerId] = useState<number>(2);
  const [partnerInfo, setPartnerInfo] = useState<{
    nickname: string;
    profileImage: string;
  } | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const {
    messages,
    chatRooms,
    isAuthenticated,
    isConnected,
    isJoined,
    currentChatRoomId,
    isLoadingMessages,
    hasMoreMessages,
    authenticate,
    connectToPartner,
    loadMoreMessages,
    loadChatRooms,
    sendTextMessage,
    sendFileMessage,
    leaveChatRoom,
    disconnect
  } = useChat({ userId, userRole });

  // URL state에서 파트너 정보 받기
  useEffect(() => {
    if (location.state) {
      const { partnerId: urlPartnerId, partnerNickname, partnerProfileImage } = location.state as any;

      if (urlPartnerId) {
        setPartnerId(urlPartnerId);
        setPartnerInfo({
          nickname: partnerNickname || '상대방',
          profileImage: partnerProfileImage || ''
        });
      }
    }
  }, [location.state]);

  // 컴포넌트 마운트 시 자동 인증
  useEffect(() => {
    if (!isAuthenticated && !isAuthenticating) {
      setIsAuthenticating(true);
      authenticate(userEmail).finally(() => {
        setIsAuthenticating(false);
      });
    }
  }, [isAuthenticated, isAuthenticating, authenticate, userEmail]);

  // 인증 완료 후 자동 연결
  useEffect(() => {
    if (isAuthenticated && partnerId && !currentChatRoomId && partnerInfo) {
      connectToPartner(partnerId);
      setSelectedChatRoomId('1'); // 임시 ID
    }
  }, [isAuthenticated, partnerId, currentChatRoomId, partnerInfo, connectToPartner]);

  // 메시지를 기존 타입으로 변환
  const convertedMessages: Message[] = messages?.map(msg => ({
    id: msg.messageId,
    senderId: msg.senderId,
    userRole: msg.userRole,
    content: msg.content,
    messageType: msg.messageType,
    createdAt: msg.createdAt,
    isMyMessage: msg.isMyMessage || false,
    fileName: msg.fileName,
    fileSize: msg.fileSize
  })) || [];

  // 현재 사용자 정보
  const currentUser: User = {
    id: userId,
    role: userRole,
    nickname: userRole === 'ADVERTISER' ? '광고주' : '인플루언서',
    profileImage: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face'
  };

  // 현재 채팅방 정보
  const chatRoom: ChatRoom | null = currentChatRoomId ? {
    id: currentChatRoomId,
    partnerId: partnerId,
    partnerNickname: partnerInfo?.nickname || (userRole === 'ADVERTISER' ? '인플루언서' : '광고주'),
    partnerProfileImage: partnerInfo?.profileImage || 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=100&h=100&fit=crop&crop=face',
    isConnected: isConnected && isJoined
  } : null;

  const handleSendMessage = async (content: string, messageType: 'TEXT' | 'FILE' = 'TEXT') => {
    if (messageType === 'TEXT') {
      await sendTextMessage(content);
    }
  };

  const handleSendFile = async (file: File) => {
    const messageType = file.type.startsWith('image/') ? 'IMAGE' : 'FILE';
    await sendFileMessage(file, messageType);
  };

  const handleChatRoomSelect = async (chatRoomId: string) => {
    if (!isAuthenticated) {
      console.log('인증이 필요합니다.');
      return;
    }

    setSelectedChatRoomId(chatRoomId);

    // 파트너와 연결 시도
    if (!currentChatRoomId) {
      await connectToPartner(partnerId);
    }
  };

  return (
    <div className="chat-layout">
      <ChatListPanel
        selectedChatRoomId={selectedChatRoomId}
        onChatRoomSelect={handleChatRoomSelect}
        chatRooms={chatRooms.map(room => ({
          id: room.chatRoomId?.toString() || room.id?.toString(),
          partnerName: room.partnerNickname || '상대방',
          partnerAvatar: room.partnerProfileImage,
          lastMessage: room.lastMessage || '새로운 채팅',
          lastMessageTime: room.lastMessageTime || '방금 전',
          unreadCount: room.unreadCount || 0,
          isOnline: room.isOnline || false
        }))}
      />

      <ChatRoomPanel
        chatRoom={chatRoom}
        messages={convertedMessages}
        currentUser={currentUser}
        onSendMessage={handleSendMessage}
        onSendFile={handleSendFile}
        onLoadMore={loadMoreMessages}
        isLoadingMessages={isLoadingMessages}
        hasMoreMessages={hasMoreMessages}
        isAuthenticated={isAuthenticated}
        isConnected={isConnected}
        isJoined={isJoined}
      />
    </div>
  );
};

export default ChatContainer;