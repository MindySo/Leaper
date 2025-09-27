import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import ChatListPanel from './ChatListPanel';
import ChatRoomPanel from './ChatRoomPanel';
import { useChat } from '../../hooks/useChat';
import { useUserStore } from '../../store/userStore';
import { useUserInfo } from '../../hooks/useUserInfo';
import '../../styles/chat/ChatContainer.css';
import type { Message, ChatRoom, User } from '../../types/chat';

interface ChatContainerProps {
  userId?: number;
  userRole?: 'INFLUENCER' | 'ADVERTISER';
  userEmail?: string; // 사용 안 함(토큰 기반)
}

const ChatContainer: React.FC<ChatContainerProps> = ({
  userId: propUserId,
  userRole: propUserRole,
}) => {
  const location = useLocation();
  const { userInfo } = useUserStore();
  const { fetchUserInfo } = useUserInfo();

  // JWT 토큰에서 사용자 정보 추출
  const getTokenInfo = () => {
    const token = localStorage.getItem('accessToken');
    if (!token) return { userId: null, userRole: null, payload: null };

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      console.log('JWT payload:', payload); // 디버깅용
      return {
        userId: payload.sub ? parseInt(payload.sub) : null,
        userRole: payload.scope?.replace('ROLE_', '') as 'INFLUENCER' | 'ADVERTISER' | null,
        payload
      };
    } catch {
      return { userId: null, userRole: null, payload: null };
    }
  };

  const { userId: tokenUserId, userRole: tokenUserRole } = getTokenInfo();
  const userIdFromStorage = localStorage.getItem('userId');
  const userRoleFromStorage = localStorage.getItem('userRole') as 'INFLUENCER' | 'ADVERTISER' | null;

  const userId = propUserId ?? tokenUserId ?? (userIdFromStorage ? parseInt(userIdFromStorage) : null);
  const userRole = propUserRole ?? tokenUserRole ?? userRoleFromStorage;

  console.log('ChatContainer - 사용자 정보:', {
    userId,
    userRole,
    propUserId,
    propUserRole,
    userIdFromStorage,
    userRoleFromStorage,
    userInfo,
    tokenUserId,
    tokenUserRole,
    accessToken: localStorage.getItem('accessToken')?.substring(0, 50) + '...'
  });

  // 로그인 정보가 없으면 에러 표시
  if (!userId || !userRole) {
    return (
      <div className="chat-layout">
        <div style={{ padding: '20px', textAlign: 'center' }}>
          <p>로그인이 필요합니다.</p>
          <p>userId: {userId}, userRole: {userRole}</p>
        </div>
      </div>
    );
  }

  // 선택된 방/파트너 상태
  const [selectedChatRoomId, setSelectedChatRoomId] = useState<string>('');
  const [partnerId, setPartnerId] = useState<number | null>(null);
  const [partnerInfo, setPartnerInfo] = useState<{ nickname: string; profileImage: string } | null>(null);

  // useChat 훅
  const {
    messages,
    chatRooms,
    isConnected,
    isJoined,
    currentChatRoomId,
    isLoadingMessages,
    hasMoreMessages,
    connectToPartner,
    loadMoreMessages,
    loadChatRooms,
    sendTextMessage,
    sendFileMessage,
    leaveChatRoom,
    disconnect,
  } = useChat({ userId, userRole });

  // 현재 로그인 여부 (토큰 기반)
  const isAuthenticated = useMemo(() => !!localStorage.getItem('accessToken'), []);

  // URL state에서 파트너 정보 받기 (선택적으로 지원)
  useEffect(() => {
    if (location.state) {
      const { partnerId: urlPartnerId, partnerNickname, partnerProfileImage } = location.state as any;
      if (urlPartnerId) {
        setPartnerId(urlPartnerId);
        setPartnerInfo({
          nickname: partnerNickname || '상대방',
          profileImage: partnerProfileImage || '',
        });
      }
    }
  }, [location.state]);

  // 마운트 시 사용자 정보 및 방 목록 로드 (토큰이 있을 때만)
  useEffect(() => {
    if (!isAuthenticated) {
      console.warn('no accessToken; please login first');
      return;
    }
    fetchUserInfo(); // 사용자 정보 로드
    loadChatRooms();
  }, [isAuthenticated, loadChatRooms, fetchUserInfo]);

  // 선택한 파트너와 자동 연결 (URL로 넘어온 partnerId가 있을 때)
  useEffect(() => {
    if (!isAuthenticated) return;
    if (partnerId && !currentChatRoomId && partnerInfo) {
      // 방이 이미 생성되어 있을 수 있으니 connectToPartner가 생성/입장까지 처리
      connectToPartner(partnerId);
      setSelectedChatRoomId(String(partnerId)); // UI용 임시 선택값
    }
  }, [isAuthenticated, partnerId, currentChatRoomId, partnerInfo, connectToPartner]);

  // 리스트 클릭 시
  const handleChatRoomSelect = useCallback(
    async (roomIdStr: string) => {
      console.log('채팅방 선택:', roomIdStr);
      console.log('현재 채팅방 목록:', chatRooms);

      if (!isAuthenticated) {
        console.log('로그인이 필요합니다.');
        return;
      }

      setSelectedChatRoomId(roomIdStr);

      // 선택한 방 정보 찾기
      const room = chatRooms.find((r: any) => {
        const rid = r.chatRoomId ?? r.id;
        console.log('방 ID 비교:', { rid, roomIdStr, match: String(rid) === roomIdStr });
        return String(rid) === roomIdStr;
      });

      console.log('찾은 방:', room);

      // 파트너 정보 세팅
      if (room?.partner) {
        console.log('파트너 정보 설정:', room.partner);
        setPartnerId(room.partner.id);
        setPartnerInfo({
          nickname: room.partner.name || (userRole === 'ADVERTISER' ? '인플루언서' : '광고주'),
          profileImage: room.partner.profileImageUrl || '',
        });
      } else {
        console.log('파트너 정보를 찾을 수 없음');
      }

      // 선택한 방이 현재 방과 다르면 새로 연결
      const selectedRoomId = parseInt(roomIdStr);
      if (room?.partner?.id && (!currentChatRoomId || currentChatRoomId !== selectedRoomId)) {
        console.log('파트너에게 연결 시도:', room.partner.id, '방:', selectedRoomId);
        await connectToPartner(room.partner.id);
      } else {
        console.log('연결 조건 불충족 또는 이미 해당 방에 연결됨:', {
          currentChatRoomId,
          selectedRoomId,
          partnerId: room?.partner?.id
        });
      }
    },
    [isAuthenticated, chatRooms, userRole, currentChatRoomId, connectToPartner]
  );

  // 메시지를 UI 타입으로 변환 (JOIN/LEAVE 타입 제외)
  const convertedMessages: Message[] =
    (messages ?? [])
      .filter((msg) => msg.messageType !== 'JOIN' && msg.messageType !== 'LEAVE')
      .map((msg) => ({
        id: msg.messageId, // string
        senderId: msg.senderId,
        userRole: msg.userRole,
        content: msg.content,
        messageType: msg.messageType,
        createdAt: msg.createdAt,
        isMyMessage: !!msg.isMyMessage,
        fileName: msg.fileName ?? undefined,
        fileSize: msg.fileSize ?? undefined,
      })) || [];

  // 현재 사용자 정보 (UI용)
  const currentUser: User = {
    id: userId,
    role: userRole,
    nickname: userRole === 'ADVERTISER' ? '광고주' : '인플루언서',
    profileImage:
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
  };

  // 현재 채팅방 정보 (UI용)
  const chatRoom: ChatRoom | null = currentChatRoomId && partnerId
    ? {
        id: currentChatRoomId,
        partnerId: partnerId,
        partnerNickname: partnerInfo?.nickname || '상대방',
        partnerProfileImage: partnerInfo?.profileImage,
        isConnected: isConnected && isJoined,
      }
    : null;

  const handleSendMessage = async (
    content: string,
    messageType: 'TEXT' | 'FILE' = 'TEXT'
  ) => {
    if (messageType === 'TEXT') {
      const success = await sendTextMessage(content);
      if (!success) {
        console.error('메시지 전송 실패');
        // TODO: 사용자에게 에러 알림 표시
      }
    }
  };

  const handleSendFile = async (file: File) => {
    console.log('ChatContainer - handleSendFile 호출됨:', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      currentChatRoomId,
      isConnected,
      isJoined
    });

    const messageType = file.type.startsWith('image/') ? 'IMAGE' : 'FILE';
    console.log('ChatContainer - 메시지 타입 결정:', messageType);

    const success = await sendFileMessage(file, messageType);
    console.log('ChatContainer - 파일 전송 결과:', success);

    if (!success) {
      console.error('파일 전송 실패');
      // TODO: 사용자에게 에러 알림 표시
    }
  };

  return (
    <div className="chat-layout">
      <ChatListPanel
        selectedChatRoomId={selectedChatRoomId}
        onChatRoomSelect={handleChatRoomSelect}
        chatRooms={(() => {
          const mappedRooms = (chatRooms ?? []).map((room: any) => ({
            id: String(room.chatRoomId ?? room.id), // 문자열 ID
            partnerName: room.partner?.name ?? '상대방',
            partnerAvatar: room.partner?.profileImageUrl ?? '',
            // lastMessage: 서버에서 제공하지 않으므로 생략
            lastMessageTime: room.lastMessageTime ?? '',
            unreadCount: room.hasUnreadMessages ? 1 : 0, // 명세상 불린만 있으므로 간단 매핑
            isOnline: room.isOnline ?? false, // 서버 제공 시 사용
          }))
          // 최신 메시지 시간순으로 정렬 (최신이 맨 위)
          .sort((a, b) => {
            const timeA = new Date(a.lastMessageTime).getTime();
            const timeB = new Date(b.lastMessageTime).getTime();
            return timeB - timeA; // 내림차순 (최신이 위)
          });
          console.log('ChatContainer - 정렬된 채팅방 목록:', mappedRooms);
          return mappedRooms;
        })()}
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