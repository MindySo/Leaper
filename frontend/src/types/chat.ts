export type UserRole = 'INFLUENCER' | 'ADVERTISER';
export type MessageType = 'TEXT' | 'IMAGE' | 'FILE' | 'JOIN' | 'LEAVE';

export interface User {
  id: number;
  role: UserRole;
  nickname: string;
  profileImage?: string;
}

export interface Message {
  id: string; // UUID라면 string, 숫자 PK면 number로
  senderId: number;
  userRole: UserRole;
  content: string | null; // 파일/이미지는 null일 수도 있음
  messageType: MessageType;
  fileName?: string;
  fileSize?: number;
  createdAt: string;
  isMyMessage?: boolean;
}

export interface ChatRoom {
  id: number; // = chatRoomId
  partnerId: number;
  partnerNickname: string;
  partnerProfileImage?: string;
  isConnected: boolean; // 백엔드 필드명이 connected면 매핑 필요
}

// === useChat / chatApiService가 기대하는 타입들 ===

export type WsEventType =
  | 'CONNECT'
  | 'CONNECT_SUCCESS'
  | 'CHAT'
  | 'FILE'
  | 'JOIN'
  | 'LEAVE'
  | 'DISCONNECT'
  | 'ERROR';

// WebSocket으로 주고받는 메시지 (서버 브로드캐스트 포맷)
export interface WebSocketMessage {
  type: WsEventType;
  chatRoomId?: number;

  // 메시지 공통
  messageId?: string;          // 커서/정렬에 쓰이므로 문자열 권장
  createdAt?: string;

  // 발신자
  senderId?: number;
  userRole?: UserRole;

  // 콘텐츠
  messageType?: 'TEXT' | 'IMAGE' | 'FILE';
  content?: string | null;     // 파일/이미지 URL도 여기로 옴
  fileName?: string | null;
  fileSize?: number | null;

  // 에러
  errorCode?: string;
  errorMessage?: string;
}

// REST/WS 처리 후 화면에서 쓰는 메시지 타입
export interface ChatMessage {
  messageId: string;           // ← useChat이 기대하는 키
  senderId: number;
  userRole: UserRole;
  content: string | null;      // TEXT=문자열, IMAGE/FILE=URL, JOIN/LEAVE는 null 가능
  messageType: MessageType;    // 'TEXT' | 'IMAGE' | 'FILE' | 'JOIN' | 'LEAVE'
  createdAt: string;
  fileName?: string | null;
  fileSize?: number | null;
  isMyMessage?: boolean;       // 클라에서 계산해서 붙임
}

// 텍스트 전송 요청 바디 (chatApiService.sendTextMessage)
export interface SendMessageRequest {
  senderId: number;
  userRole: UserRole;
  messageType: 'TEXT' | 'IMAGE' | 'FILE';
  content?: string | null;     // TEXT일 때만 필요
}