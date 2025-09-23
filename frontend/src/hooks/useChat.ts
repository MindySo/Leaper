// src/hooks/useChat.ts
import { useState, useCallback, useRef } from 'react';
import { useWebSocket } from './useWebSocket';
import { chatApiService } from '../services/chatApi';
import type { ChatMessage, WebSocketMessage } from '../types/chat';

interface UseChatProps {
  userId: number;
  userRole: 'INFLUENCER' | 'ADVERTISER';
}

type MessageId = string;

export const useChat = ({ userId, userRole }: UseChatProps) => {
  // --- state ---
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatRooms, setChatRooms] = useState<any[]>([]);
  const [isJoined, setIsJoined] = useState(false);
  const [currentChatRoomId, setCurrentChatRoomId] = useState<number | null>(null);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);

  // 가장 오래된(위쪽) 메시지의 messageId (문자열)
  const oldestMessageIdRef = useRef<MessageId | null>(null);

  // ---- helpers ----
  const toMyFlag = (senderId: number, role: 'INFLUENCER' | 'ADVERTISER') => {
    const isMyMessage = senderId === userId && role === userRole;
    console.log('isMyMessage 계산:', { senderId, role, userId, userRole, isMyMessage });
    return isMyMessage;
  };

  const sortAscByCreatedAt = (arr: ChatMessage[]) =>
    [...arr].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  // --- WS message handler ---
  const handleWebSocketMessage = useCallback(
    (message: WebSocketMessage) => {
      console.log('WebSocket 메시지 수신:', message);

      // 방 id가 포함되어 있고, 현재 방이 아니면 무시
      if (message.chatRoomId && currentChatRoomId && message.chatRoomId !== currentChatRoomId) {
        console.log('⚠️ 다른 방의 메시지라서 무시:', { messageChatRoomId: message.chatRoomId, currentChatRoomId });
        return;
      } else {
        console.log('✅ 메시지 수신 조건 통과:', { messageChatRoomId: message.chatRoomId, currentChatRoomId });
      }

      switch (message.type) {
        case 'CONNECT_SUCCESS': {
          setIsJoined(true);
          if (message.chatRoomId) setCurrentChatRoomId(message.chatRoomId);
          break;
        }

        // 서버가 type: 'CHAT'으로 보내고 message.messageType 으로 TEXT/IMAGE/FILE을 구분하는 경우 포함
        case 'CHAT':
        case 'FILE': {
          console.log('CHAT/FILE 메시지 처리 중:', message);
          const mt = (message.messageType ?? 'TEXT') as ChatMessage['messageType'];
          // 명세: 파일/이미지는 content에 URL, fileName/size 포함 가능
          if (message.senderId && message.userRole) {
            const newMsg: ChatMessage = {
              messageId: (message.messageId as MessageId) || String(Date.now()),
              senderId: message.senderId,
              userRole: message.userRole,
              content: message.content ?? '', // 파일/이미지는 URL
              messageType: mt,
              fileName: message.fileName ?? null,
              fileSize: message.fileSize ?? null,
              createdAt: message.createdAt || new Date().toISOString(), // 백엔드에서 안보내면 현재 시간 사용
              isMyMessage: toMyFlag(message.senderId, message.userRole),
            };
            console.log('새 메시지 추가:', newMsg);
            setMessages((prev) => {
              const next = sortAscByCreatedAt([...(prev ?? []), newMsg]);
              oldestMessageIdRef.current = (next[0]?.messageId as MessageId) ?? null;
              console.log('메시지 목록 업데이트:', next);
              return next;
            });

            // 새 메시지 수신 시 채팅방 목록 새로고침 (순서 업데이트)
            loadChatRooms();
          } else {
            console.log('메시지 필수 정보 누락:', { senderId: message.senderId, userRole: message.userRole });
          }
          break;
        }

        case 'JOIN':
        case 'LEAVE':
        case 'DISCONNECT': {
          // 시스템 메시지: 필요하면 UI 표시로 확장 가능
          console.log(`[SYS] ${message.userRole}-${message.senderId} ${message.type}`);
          break;
        }

        case 'ERROR': {
          console.error('WebSocket 오류:', message.content);
          break;
        }
      }
    },
    // ❗ messages 제거(불필요 + 성능/루프 이슈)
    [currentChatRoomId, userId, userRole]
  );

  // --- WS wiring ---
  const { isConnected, connect, disconnect, sendMessage: sendWebSocketMessage } = useWebSocket({
    onMessage: handleWebSocketMessage,
    onConnect: () => console.log('WebSocket 연결됨'),
    onDisconnect: () => {
      setIsJoined(false);
      setCurrentChatRoomId(null);
    },
  });

  // --- REST: 채팅방 목록 ---
  const loadChatRooms = useCallback(async () => {
    try {
      console.log('채팅방 목록 로드 시작 - userRole:', userRole, 'userId:', userId);
      // chatApiService.getChatRooms()는 배열을 반환하도록 구성됨
      const rooms = await chatApiService.getChatRooms();
      console.log('채팅방 목록 응답:', rooms);
      console.log('채팅방 개수:', Array.isArray(rooms) ? rooms.length : 0);
      setChatRooms(Array.isArray(rooms) ? rooms : []);
    } catch (e) {
      console.error('채팅방 목록 로드 실패:', e);
      setChatRooms([]); // 에러 시 빈 배열로 설정
    }
  }, [userRole, userId]);

  // --- REST: 메시지 조회 ---
  const loadMessages = useCallback(
    async (chatRoomId: number, before?: MessageId) => {
      if (isLoadingMessages) return;
      setIsLoadingMessages(true);

      try {
        const res = await chatApiService.loadChatMessages(chatRoomId, { before });
        if (res?.status === 'SUCCESS') {
          const fetched = (res.data?.messages ?? []).map((m: any) => {
            const msg: ChatMessage = {
              messageId: m.messageId as MessageId,
              senderId: m.senderId,
              userRole: m.userRole,
              content: m.content ?? '',
              messageType: m.messageType, // 'TEXT' | 'IMAGE' | 'FILE' | 'JOIN' | 'LEAVE'
              fileName: m.fileName ?? null,
              fileSize: m.fileSize ?? null,
              createdAt: m.createdAt,
              isMyMessage: toMyFlag(m.senderId, m.userRole),
            };
            return msg;
          });

          // 서버 정렬이 어떤 방향이든, 항상 오름차순으로 만들어 두자
          const asc = sortAscByCreatedAt(fetched);

          if (asc.length > 0) {
            if (before) {
              // 더 이전 페이지(위로 스크롤): 맨 앞에 붙임
              setMessages((prev) => sortAscByCreatedAt([...(asc), ...(prev ?? [])]));
            } else {
              // 최초 로드: 새로 세팅
              setMessages(asc);
            }
            // 가장 오래된 커서 갱신 (오름차순 첫 요소)
            oldestMessageIdRef.current = asc[0].messageId as MessageId;
          }

          setHasMoreMessages(!!res.data?.hasMore);
        }
      } catch (e) {
        console.error('메시지 로드 실패:', e);
      } finally {
        setIsLoadingMessages(false);
      }
    },
    [isLoadingMessages, userId, userRole]
  );

  // --- 채팅방 생성 + 입장 ---
  const connectToPartner = useCallback(
    async (partnerId: number): Promise<boolean> => {
      try {
        // 1) 방 생성(REST)
        const chatRoomResult = await chatApiService.createChatRoom(userId, partnerId, userRole);
        if (!chatRoomResult?.success || !chatRoomResult?.chatRoomId) {
          console.error('채팅방 생성 실패:', chatRoomResult?.error);
          return false;
        }
        const chatRoomId = chatRoomResult.chatRoomId as number;
        setCurrentChatRoomId(chatRoomId);

        // 2) 소켓 연결 보장
        await connect(); // useWebSocket: Promise 기반

        // 3) 방 입장 CONNECT
        const sent = sendWebSocketMessage({
          type: 'CONNECT',
          chatRoomId,
          senderId: userId,
          userRole,
        });
        if (!sent) {
          console.error('CONNECT 전송 실패');
          return false;
        }

        // 4) 기존 메시지 로드 (최신까지)
        await loadMessages(chatRoomId);

        return true;
      } catch (e) {
        console.error('연결 실패:', e);
        return false;
      }
    },
    // ❗ Hooks 규칙: loadMessages 포함
    [userId, userRole, connect, sendWebSocketMessage, loadMessages]
  );

  // --- 더 보기 (이전 페이지) ---
  const loadMoreMessages = useCallback(() => {
    if (currentChatRoomId && oldestMessageIdRef.current && hasMoreMessages && !isLoadingMessages) {
      loadMessages(currentChatRoomId, oldestMessageIdRef.current);
    }
  }, [currentChatRoomId, hasMoreMessages, isLoadingMessages, loadMessages]);

  // --- REST: 텍스트 전송 ---
  const sendTextMessage = useCallback(
    async (content: string): Promise<boolean> => {
      console.log('sendTextMessage 호출:', { currentChatRoomId, userId, userRole, content });

      if (!currentChatRoomId) {
        console.error('currentChatRoomId가 없습니다:', currentChatRoomId);
        return false;
      }

      if (!content.trim()) {
        console.error('메시지 내용이 비어있습니다');
        return false;
      }

      try {
        const requestData = {
          senderId: userId,
          userRole,
          content: content.trim(),
          messageType: 'TEXT' as const,
        };
        console.log('API 요청 데이터:', requestData);

        const ok = await chatApiService.sendTextMessage(currentChatRoomId, requestData);
        console.log('API 응답:', ok);
        return !!ok;
      } catch (e) {
        console.error('메시지 전송 실패:', e);
        return false;
      }
    },
    [currentChatRoomId, userId, userRole]
  );

  // --- REST: 파일/이미지 전송 ---
  const sendFileMessage = useCallback(
    async (file: File, messageType: 'IMAGE' | 'FILE'): Promise<boolean> => {
      if (!currentChatRoomId) return false;
      try {
        const ok = await chatApiService.sendFileMessage(
          currentChatRoomId,
          file,
          userId,
          userRole,
          messageType
        );
        return !!ok;
      } catch (e) {
        console.error('파일 전송 실패:', e);
        return false;
      }
    },
    [currentChatRoomId, userId, userRole]
  );

  // --- REST: 방 나가기 ---
  const leaveChatRoom = useCallback(async (): Promise<boolean> => {
    if (!currentChatRoomId) return false;
    try {
      const ok = await chatApiService.leaveChatRoom(currentChatRoomId);
      if (ok) {
        setCurrentChatRoomId(null);
        setIsJoined(false);
        setMessages([]);
        oldestMessageIdRef.current = null;
        setHasMoreMessages(true);
      }
      return !!ok;
    } catch (e) {
      console.error('채팅방 나가기 실패:', e);
      return false;
    }
  }, [currentChatRoomId]);

  return {
    // 상태
    messages,
    chatRooms,
    isConnected,
    isJoined,
    currentChatRoomId,
    isLoadingMessages,
    hasMoreMessages,

    // 액션
    connectToPartner,
    loadMoreMessages,
    loadChatRooms,
    sendTextMessage,
    sendFileMessage,
    leaveChatRoom,
    disconnect,
  };
};