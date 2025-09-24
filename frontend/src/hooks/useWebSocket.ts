import { useState, useRef, useCallback } from 'react';
// ❗ types 경로 통일
import type { WebSocketMessage } from '../types/chat';

interface UseWebSocketProps {
  onMessage: (message: WebSocketMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Event) => void;
}

type ConnectOpts = {
  url?: string;   // 필요하면 개별 연결 시 오버라이드
  token?: string; // 서버가 ?token= 으로 받는 경우 (옵션)
};

export const useWebSocket = ({
  onMessage,
  onConnect,
  onDisconnect,
  onError,
}: UseWebSocketProps) => {
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  // .env 우선 사용, 없으면 현재 페이지 기준으로 자동 추론 (https -> wss, http -> ws)
  const ENV_WS = import.meta.env.VITE_WS_URL as string | undefined;
  const DEFAULT_URL = ENV_WS ?? (() => {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host; // 예: 3.36.111.119.nip.io 또는 localhost:5173
    // 백엔드가 같은 도메인에서 /ws/chat 를 서빙한다고 가정
    return `${proto}//${host}/ws/chat`;
  })();

  const isOpen = () => wsRef.current?.readyState === WebSocket.OPEN;

  /** 연결: onopen 에서 resolve -> 열린 뒤 다음 단계 진행 보장 */
  const connect = useCallback(
    (opts?: ConnectOpts): Promise<void> => {
      const baseUrl = opts?.url ?? DEFAULT_URL;
      const finalUrl = opts?.token
        ? `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(opts.token)}`
        : baseUrl;

      console.log('WebSocket 연결 시도:', finalUrl);

      // 이미 열려있으면 즉시 resolve
      if (isOpen()) {
        console.log('WebSocket 이미 연결됨');
        return Promise.resolve();
      }

      return new Promise<void>((resolve, reject) => {
        try {
          const ws = new WebSocket(finalUrl);
          wsRef.current = ws;

          ws.onopen = () => {
            console.log('[WS] open:', finalUrl);
            setIsConnected(true);
            onConnect?.();
            resolve();
          };

          ws.onmessage = (event) => {
            try {
              // console.log('[WS] recv:', event.data);
              const msg: WebSocketMessage = JSON.parse(event.data);
              onMessage(msg);
            } catch (e) {
              console.error('[WS] parse error:', e);
            }
          };

          ws.onclose = (evt) => {
            console.log(`[WS] close: ${evt.code} ${evt.reason}`);
            setIsConnected(false);
            onDisconnect?.();
          };

          ws.onerror = (err) => {
            console.error('[WS] error:', err);
            onError?.(err);
            reject(err);
          };
        } catch (e) {
          reject(e);
        }
      });
    },
    [DEFAULT_URL, onConnect, onDisconnect, onError, onMessage]
  );

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  /** 송신: readyState=OPEN일 때만 */
  const sendMessage = useCallback((message: WebSocketMessage) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      console.error('[WS] not open, cannot send');
      return false;
    }
    try {
      const s = JSON.stringify(message);
      ws.send(s);
      // console.log('[WS] send:', s);
      return true;
    } catch (e) {
      console.error('[WS] send fail:', e);
      return false;
    }
  }, []);

  return { isConnected, connect, disconnect, sendMessage };
};