import { useState, useCallback, useRef } from 'react';
import { useWebSocket } from './useWebSocket';
import { chatApiService } from '../services/chatApi';
import type { ChatMessage, WebSocketMessage } from '../types/websocket';

interface UseChatProps {
  userId: number;
  userRole: 'INFLUENCER' | 'ADVERTISER';
}

export const useChat = ({ userId, userRole }: UseChatProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>();
  const [chatRooms, setChatRooms] = useState<any[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isJoined, setIsJoined] = useState(false);
  const [currentChatRoomId, setCurrentChatRoomId] = useState<number | null>(null);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);

  const oldestMessageIdRef = useRef<number | null>(null);

  // WebSocket 메시지 처리
  const handleWebSocketMessage = useCallback((message: WebSocketMessage) => {
    switch (message.type) {
      case 'CONNECT_SUCCESS':
        setIsJoined(true);
        if (message.chatRoomId) {
          setCurrentChatRoomId(message.chatRoomId);
        }
        break;

      case 'CHAT':
        if (message.content && message.senderId && message.userRole && message.createdAt) {
          const newMessage: ChatMessage = {
            messageId: message.messageId || Date.now(),
            senderId: message.senderId,
            userRole: message.userRole,
            content: message.content,
            messageType: 'TEXT',
            createdAt: message.createdAt,
            isMyMessage: message.senderId === userId && message.userRole === userRole
          };

          setMessages(prev => prev ? [...prev, newMessage] : [newMessage]);
        }
        break;

      case 'FILE':
        if (message.fileName && message.fileUrl && message.senderId && message.userRole && message.createdAt) {
          const newMessage: ChatMessage = {
            messageId: message.messageId || Date.now(),
            senderId: message.senderId,
            userRole: message.userRole,
            content: message.fileUrl,
            messageType: message.messageType || 'FILE',
            fileName: message.fileName,
            fileSize: message.fileSize,
            createdAt: message.createdAt,
            isMyMessage: message.senderId === userId && message.userRole === userRole
          };

          setMessages(prev => prev ? [...prev, newMessage] : [newMessage]);
        }
        break;

      case 'JOIN':
      case 'LEAVE':
      case 'DISCONNECT':
        // 시스템 메시지는 로그만 출력
        console.log(`${message.userRole}-${message.senderId}님이 ${message.type}`);
        break;

      case 'ERROR':
        console.error('WebSocket 오류:', message.content);
        break;
    }
  }, [userId, userRole]);

  const { isConnected, connect, disconnect, sendMessage: sendWebSocketMessage } = useWebSocket({
    onMessage: handleWebSocketMessage,
    onConnect: () => console.log('WebSocket 연결됨'),
    onDisconnect: () => {
      setIsJoined(false);
      setCurrentChatRoomId(null);
    }
  });

  // 인증
  const authenticate = useCallback(async (email: string): Promise<boolean> => {
    try {
      const response = await chatApiService.generateJwtToken(userId, userRole, email);

      if (response.status === 'SUCCESS') {
        setIsAuthenticated(true);
        // 인증 성공 후 채팅방 목록 로드
        loadChatRooms();
        return true;
      } else {
        console.error('인증 실패:', response.message);
        return false;
      }
    } catch (error) {
      console.error('인증 오류:', error);
      return false;
    }
  }, [userId, userRole]);

  // 채팅방 목록 로드
  const loadChatRooms = useCallback(async () => {
    try {
      const rooms = await chatApiService.getChatRooms();
      setChatRooms(rooms);
    } catch (error) {
      console.error('채팅방 목록 로드 실패:', error);
    }
  }, []);

  // 채팅방 연결
  const connectToPartner = useCallback(async (partnerId: number): Promise<boolean> => {
    if (!isAuthenticated) {
      console.error('먼저 인증을 완료해주세요.');
      return false;
    }

    try {
      // 1. 채팅방 생성
      const chatRoomResult = await chatApiService.createChatRoom(userId, partnerId, userRole);
      if (!chatRoomResult.success) {
        console.error('채팅방 생성 실패:', chatRoomResult.error);
        return false;
      }

      const chatRoomId = chatRoomResult.chatRoomId!;
      setCurrentChatRoomId(chatRoomId);

      // 2. WebSocket 연결
      if (!isConnected) {
        connect();
        // WebSocket 연결 대기
        await new Promise<void>((resolve, reject) => {
          let attempts = 0;
          const maxAttempts = 50;

          const checkConnection = () => {
            attempts++;
            if (isConnected) {
              resolve();
            } else if (attempts >= maxAttempts) {
              reject(new Error('WebSocket 연결 시간 초과'));
            } else {
              setTimeout(checkConnection, 100);
            }
          };
          checkConnection();
        });
      }

      // 3. 채팅방 참여
      const connectMessage: WebSocketMessage = {
        type: 'CONNECT',
        chatRoomId,
        senderId: userId,
        userRole
      };

      sendWebSocketMessage(connectMessage);

      // 4. 기존 메시지 로드
      await loadMessages(chatRoomId);

      return true;
    } catch (error) {
      console.error('연결 실패:', error);
      return false;
    }
  }, [isAuthenticated, userId, userRole, isConnected, connect, sendWebSocketMessage]);

  // 메시지 로드
  const loadMessages = useCallback(async (chatRoomId: number, before?: number) => {
    if (isLoadingMessages) return;

    setIsLoadingMessages(true);

    try {
      const response = await chatApiService.loadChatMessages(chatRoomId, before);

      if (response.status === 'SUCCESS') {
        const newMessages = response.data.messages.map(msg => ({
          ...msg,
          isMyMessage: msg.senderId === userId && msg.userRole === userRole
        }));

        if (newMessages.length > 0) {
          if (before) {
            // 이전 메시지 로드 시 맨 위에 추가
            setMessages(prev => prev ? [...newMessages.reverse(), ...prev] : newMessages.reverse());
            oldestMessageIdRef.current = newMessages[newMessages.length - 1].messageId;
          } else {
            // 최초 로드 시
            setMessages(newMessages.reverse());
            oldestMessageIdRef.current = newMessages[newMessages.length - 1].messageId;
          }
        }

        setHasMoreMessages(response.data.hasMore);
      }
    } catch (error) {
      console.error('메시지 로드 실패:', error);
    } finally {
      setIsLoadingMessages(false);
    }
  }, [isLoadingMessages, userId, userRole]);

  // 더 많은 메시지 로드
  const loadMoreMessages = useCallback(() => {
    if (currentChatRoomId && oldestMessageIdRef.current && hasMoreMessages && !isLoadingMessages) {
      loadMessages(currentChatRoomId, oldestMessageIdRef.current);
    }
  }, [currentChatRoomId, hasMoreMessages, isLoadingMessages, loadMessages]);

  // 텍스트 메시지 전송
  const sendTextMessage = useCallback(async (content: string): Promise<boolean> => {
    if (!currentChatRoomId || !content.trim()) {
      return false;
    }

    try {
      const success = await chatApiService.sendTextMessage(currentChatRoomId, {
        senderId: userId,
        content: content.trim(),
        userRole,
        messageType: 'TEXT'
      });

      return success;
    } catch (error) {
      console.error('메시지 전송 실패:', error);
      return false;
    }
  }, [currentChatRoomId, userId, userRole]);

  // 파일 메시지 전송
  const sendFileMessage = useCallback(async (file: File, messageType: 'IMAGE' | 'FILE'): Promise<boolean> => {
    if (!currentChatRoomId) {
      return false;
    }

    try {
      const success = await chatApiService.sendFileMessage(
        currentChatRoomId,
        file,
        userId,
        userRole,
        messageType
      );

      return success;
    } catch (error) {
      console.error('파일 전송 실패:', error);
      return false;
    }
  }, [currentChatRoomId, userId, userRole]);

  // 채팅방 나가기
  const leaveChatRoom = useCallback(async (): Promise<boolean> => {
    if (!currentChatRoomId) {
      return false;
    }

    try {
      const success = await chatApiService.leaveChatRoom(currentChatRoomId);

      if (success) {
        setCurrentChatRoomId(null);
        setIsJoined(false);
        setMessages([]);
        oldestMessageIdRef.current = null;
        setHasMoreMessages(true);
      }

      return success;
    } catch (error) {
      console.error('채팅방 나가기 실패:', error);
      return false;
    }
  }, [currentChatRoomId]);

  return {
    // 상태
    messages,
    chatRooms,
    isAuthenticated,
    isConnected,
    isJoined,
    currentChatRoomId,
    isLoadingMessages,
    hasMoreMessages,

    // 액션
    authenticate,
    connectToPartner,
    loadMoreMessages,
    loadChatRooms,
    sendTextMessage,
    sendFileMessage,
    leaveChatRoom,
    disconnect
  };
};