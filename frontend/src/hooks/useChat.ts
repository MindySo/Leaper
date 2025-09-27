// src/hooks/useChat.ts
import { useState, useCallback, useRef } from 'react';
import { useWebSocket } from './useWebSocket';
import { chatApiService } from '../services/chatApi';
import { containsProfanity } from '../utils/profanityFilter';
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
    return isMyMessage;
  };

  const sortAscByCreatedAt = (arr: ChatMessage[]) =>
    [...arr].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  // --- WS message handler ---
  const handleWebSocketMessage = useCallback(
    (message: WebSocketMessage) => {
      console.log('[WS] 받은 메시지:', {
        type: message.type,
        chatRoomId: message.chatRoomId,
        currentChatRoomId,
        content: message.content
      });

      // CONNECT_SUCCESS가 아닌 모든 메시지에 대해 채팅방 ID 체크
      if (message.type !== 'CONNECT_SUCCESS') {
        // 현재 채팅방이 없으면 모든 메시지 무시
        if (!currentChatRoomId) {
          console.log('[WS] 현재 채팅방이 없어서 메시지 무시:', message.type);
          return;
        }

        // 메시지에 채팅방 ID가 있고 현재 채팅방과 다르면 채팅방 목록만 업데이트
        if (message.chatRoomId && message.chatRoomId !== currentChatRoomId) {
          console.log('[WS] 다른 채팅방 메시지 - 채팅방 목록 업데이트:', message.chatRoomId);
          // 다른 채팅방의 메시지이지만 채팅방 목록은 새로고침 (새 메시지 알림용)
          if (message.type === 'CHAT' || message.type === 'FILE') {
            loadChatRooms();
          }
          return;
        }

        // 채팅/파일 메시지인데 채팅방 ID가 없으면 무시 (안전장치)
        if ((message.type === 'CHAT' || message.type === 'FILE') && !message.chatRoomId) {
          console.log('[WS] 채팅방 ID가 없는 CHAT/FILE 메시지 무시');
          return;
        }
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

            setMessages((prev) => {
              // 중복 메시지 체크 (내가 보낸 메시지의 경우 임시 메시지 제거)
              const filteredPrev = prev.filter(msg => {
                // 임시 메시지 ID 패턴 체크
                const isTempMsg = msg.messageId.toString().startsWith('temp-');

                // 파일/이미지 메시지의 경우 fileName으로도 비교
                const isSameContent = msg.senderId === newMsg.senderId &&
                                    msg.userRole === newMsg.userRole &&
                                    msg.messageType === newMsg.messageType &&
                                    (msg.messageType === 'TEXT' ?
                                      msg.content === newMsg.content :
                                      msg.fileName === newMsg.fileName);

                // 임시 메시지이면서 같은 내용이면 제거
                return !(isTempMsg && isSameContent);
              });

              const next = sortAscByCreatedAt([...filteredPrev, newMsg]);
              oldestMessageIdRef.current = (next[0]?.messageId as MessageId) ?? null;
              return next;
            });

            // 새 메시지 수신 시 채팅방 목록 새로고침 (순서 업데이트)
            loadChatRooms();
          } else {
          }
          break;
        }

        case 'JOIN':
        case 'LEAVE':
        case 'DISCONNECT': {
          // 시스템 메시지: 필요하면 UI 표시로 확장 가능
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
    onConnect: () => {},
    onDisconnect: () => {
      setIsJoined(false);
      setCurrentChatRoomId(null);
    },
  });

  // --- REST: 채팅방 목록 ---
  const loadChatRooms = useCallback(async () => {
    try {
      // chatApiService.getChatRooms()는 배열을 반환하도록 구성됨
      const rooms = await chatApiService.getChatRooms();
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

      if (!currentChatRoomId) {
        console.error('currentChatRoomId가 없습니다:', currentChatRoomId);
        return false;
      }

      if (!content.trim()) {
        console.error('메시지 내용이 비어있습니다');
        return false;
      }

      // 욕설 필터링 체크
      if (containsProfanity(content.trim())) {
        // 욕설 감지 시 안내 메시지를 채팅창에 표시
        const warningMessage: ChatMessage = {
          messageId: `warning-${Date.now()}` as MessageId,
          senderId: 0, // 시스템 메시지로 표시
          userRole: 'SYSTEM' as any,
          content: '⚠️ 부적절한 언어가 포함되어 메시지를 전송할 수 없습니다. 비즈니스 채팅에 적합한 언어를 사용해 주세요.',
          messageType: 'TEXT',
          fileName: null,
          fileSize: null,
          createdAt: new Date().toISOString(),
          isMyMessage: false,
        };

        setMessages((prev) => {
          const next = sortAscByCreatedAt([...(prev ?? []), warningMessage]);
          return next;
        });

        return false; // 전송 실패로 처리
      }

      // 낙관적 업데이트: 메시지를 즉시 화면에 표시
      const optimisticMessage: ChatMessage = {
        messageId: `temp-${Date.now()}` as MessageId,
        senderId: userId,
        userRole,
        content: content.trim(),
        messageType: 'TEXT',
        fileName: null,
        fileSize: null,
        createdAt: new Date().toISOString(),
        isMyMessage: true,
      };

      setMessages((prev) => {
        const next = sortAscByCreatedAt([...(prev ?? []), optimisticMessage]);
        return next;
      });

      try {
        const requestData = {
          senderId: userId,
          userRole,
          content: content.trim(),
          messageType: 'TEXT' as const,
        };

        const ok = await chatApiService.sendTextMessage(currentChatRoomId, requestData);
        return !!ok;
      } catch (e) {
        console.error('메시지 전송 실패:', e);
        // 전송 실패 시 낙관적 메시지 제거
        setMessages((prev) =>
          prev.filter(msg => msg.messageId !== optimisticMessage.messageId)
        );
        return false;
      }
    },
    [currentChatRoomId, userId, userRole]
  );

  // --- REST: 파일/이미지 전송 ---
  const sendFileMessage = useCallback(
    async (file: File, messageType: 'IMAGE' | 'FILE'): Promise<boolean> => {
      if (!currentChatRoomId) return false;

      // 낙관적 업데이트: 파일을 즉시 화면에 표시
      const optimisticMessage: ChatMessage = {
        messageId: `temp-file-${Date.now()}` as MessageId,
        senderId: userId,
        userRole,
        content: messageType === 'IMAGE' ? URL.createObjectURL(file) : '', // 이미지는 미리보기 URL
        messageType,
        fileName: file.name,
        fileSize: file.size,
        createdAt: new Date().toISOString(),
        isMyMessage: true,
      };

      setMessages((prev) => {
        const next = sortAscByCreatedAt([...(prev ?? []), optimisticMessage]);
        return next;
      });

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
        // 전송 실패 시 낙관적 메시지 제거
        setMessages((prev) =>
          prev.filter(msg => msg.messageId !== optimisticMessage.messageId)
        );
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