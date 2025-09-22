export type UserRole = 'INFLUENCER' | 'ADVERTISER';
export type MessageType = 'TEXT' | 'IMAGE' | 'FILE' | 'JOIN' | 'LEAVE';

export interface User {
  id: number;
  role: UserRole;
  nickname: string;
  profileImage?: string;
}

export interface Message {
  id: number;
  senderId: number;
  userRole: UserRole;
  content: string;
  messageType: MessageType;
  fileName?: string;
  fileSize?: number;
  createdAt: string;
  isMyMessage?: boolean;
}

export interface ChatRoom {
  id: number;
  partnerId: number;
  partnerNickname: string;
  partnerProfileImage?: string;
  isConnected: boolean;
}