export type UserRole = 'INFLUENCER' | 'ADVERTISER';
export type MessageType = 'TEXT' | 'IMAGE' | 'FILE' | 'JOIN' | 'LEAVE';

// === REST 모델 ===

export interface ChatRoomListItem {
  chatRoomId: number;
  partner: {
    id: number;
    name: string;
    profileImageUrl?: string;
  };
  hasUnreadMessages: boolean;
  lastMessageTime: string; // ISO
}

export interface ChatRoomsResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    chatRooms: ChatRoomListItem[];
  };
  message?: string;
}

export interface ChatMessage {
  messageId: string;            // ← 커서와 일치(문자열)
  senderId: number;
  userRole: UserRole;
  content: string | null;       // TEXT=문자열, IMAGE/FILE=URL 문자열, 시스템(JOIN/LEAVE)=null 가능
  messageType: MessageType;     // 'TEXT' | 'IMAGE' | 'FILE' | 'JOIN' | 'LEAVE'
  createdAt: string;            // ISO
  fileName?: string | null;
  fileSize?: number | null;
  isMyMessage?: boolean;        // 클라이언트에서 계산해 붙임
}

export interface MessagesResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    messages: ChatMessage[];
    hasMore: boolean;
  };
  message?: string;
}

export interface ChatRoomResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    chatRoomId: number;
    errorCode?: string;
  };
  message?: string;
}

export interface SendMessageRequest {
  senderId: number;
  userRole: UserRole;
  messageType: 'TEXT' | 'IMAGE' | 'FILE';
  content?: string | null; // TEXT일 때만 필요. IMAGE/FILE은 서버가 업로드 결과로 URL 생성
}

// === WebSocket 모델 ===

export type WsEventType =
  | 'CONNECT'
  | 'CONNECT_SUCCESS'
  | 'CHAT'
  | 'FILE'
  | 'JOIN'
  | 'LEAVE'
  | 'DISCONNECT'
  | 'ERROR';

export interface WebSocketMessage {
  type: WsEventType;
  chatRoomId?: number;

  // 메시지 공통
  messageId?: string;      // ← 문자열
  createdAt?: string;

  // 발신자 정보
  senderId?: number;
  userRole?: UserRole;

  // 콘텐츠
  messageType?: 'TEXT' | 'IMAGE' | 'FILE'; // WS로 오는 경우 TEXT/IMAGE/FILE 구분
  content?: string | null;  // 파일/이미지는 URL이 content에 들어옴 (fileUrl는 쓰지 않음)
  fileName?: string | null;
  fileSize?: number | null;

  // 에러
  errorCode?: string;
  errorMessage?: string;
}

// === (선택) 클라이언트 측 가공 모델 ===

export interface UiMessage extends ChatMessage {
  // 필요 시 UI 전용 필드 확장
}