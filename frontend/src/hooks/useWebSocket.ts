import { useState, useRef, useCallback } from 'react';
import type { WebSocketMessage } from '../types/websocket';

interface UseWebSocketProps {
  onMessage: (message: WebSocketMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Event) => void;
}

export const useWebSocket = ({ onMessage, onConnect, onDisconnect, onError }: UseWebSocketProps) => {
  const [isConnected, setIsConnected] = useState(false);
  const websocketRef = useRef<WebSocket | null>(null);

  const connect = useCallback(() => {
    const wsUrl = 'ws://localhost:8080/ws/chat';

    try {
      websocketRef.current = new WebSocket(wsUrl);

      websocketRef.current.onopen = () => {
        console.log('WebSocket 연결 성공');
        setIsConnected(true);
        onConnect?.();
      };

      websocketRef.current.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          console.log('수신:', event.data);
          onMessage(message);
        } catch (error) {
          console.error('메시지 파싱 오류:', error);
        }
      };

      websocketRef.current.onclose = (event) => {
        console.log(`WebSocket 연결 종료: ${event.code} ${event.reason}`);
        setIsConnected(false);
        onDisconnect?.();
      };

      websocketRef.current.onerror = (error) => {
        console.error('WebSocket 오류:', error);
        onError?.(error);
      };

    } catch (error) {
      console.error('연결 실패:', error);
    }
  }, [onMessage, onConnect, onDisconnect, onError]);

  const disconnect = useCallback(() => {
    if (websocketRef.current) {
      websocketRef.current.close();
      websocketRef.current = null;
    }
  }, []);

  const sendMessage = useCallback((message: WebSocketMessage) => {
    if (!isConnected || !websocketRef.current) {
      console.error('WebSocket이 연결되어 있지 않습니다.');
      return false;
    }

    try {
      const messageStr = JSON.stringify(message);
      websocketRef.current.send(messageStr);
      console.log('전송:', messageStr);
      return true;
    } catch (error) {
      console.error('메시지 전송 실패:', error);
      return false;
    }
  }, [isConnected]);

  return {
    isConnected,
    connect,
    disconnect,
    sendMessage
  };
};