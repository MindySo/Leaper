export interface WebSocketMessage {
  type: 'CONNECT' | 'CHAT' | 'FILE' | 'CONNECT_SUCCESS' | 'JOIN' | 'LEAVE' | 'DISCONNECT' | 'ERROR';
  chatRoomId?: number;
  senderId?: number;
  userRole?: 'INFLUENCER' | 'ADVERTISER';
  content?: string;
  messageType?: 'TEXT' | 'IMAGE' | 'FILE';
  fileName?: string;
  fileUrl?: string;
  fileSize?: number;
  createdAt?: string;
  messageId?: number;
}

export interface ChatMessage {
  messageId: number;
  senderId: number;
  userRole: 'INFLUENCER' | 'ADVERTISER';
  content: string;
  messageType: 'TEXT' | 'IMAGE' | 'FILE';
  fileName?: string;
  fileSize?: number;
  createdAt: string;
  isMyMessage?: boolean;
}

export interface SendMessageRequest {
  senderId: number;
  content: string;
  userRole: 'INFLUENCER' | 'ADVERTISER';
  messageType: 'TEXT' | 'IMAGE' | 'FILE';
}

export interface ChatRoomResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    chatRoomId: number;
    errorCode?: string;
  };
}

export interface MessagesResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    messages: ChatMessage[];
    hasMore: boolean;
  };
}

export interface AuthResponse {
  status: 'SUCCESS' | 'ERROR';
  token?: string;
  message?: string;
}