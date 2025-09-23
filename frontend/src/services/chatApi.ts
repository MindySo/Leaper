import apiClient from '../api/client';

// 필요 시 프로젝트 공통 타입으로 대체/수정하세요
export type UserRole = 'INFLUENCER' | 'ADVERTISER';

export interface SendMessageRequest {
  senderId: number;
  userRole: UserRole;
  content: string;
  messageType: 'TEXT';
}

export interface MessagesResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    messages: Array<{
      messageId: string;
      senderId: number;
      userRole: UserRole;
      content: string | null;
      messageType: 'TEXT' | 'IMAGE' | 'FILE' | 'JOIN' | 'LEAVE';
      createdAt: string;
      fileName?: string | null;
      fileSize?: number | null;
    }>;
    hasMore: boolean;
  };
  message?: string;
}

export interface ChatRoomResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    chatRoomId: number;
  };
  message?: string;
}

export interface ChatRoomListItem {
  chatRoomId: number;
  partner: {
    id: number;
    name: string;
    profileImageUrl: string;
  };
  hasUnreadMessages: boolean;
  lastMessageTime: string;
}

export interface ChatRoomListResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    chatRooms: ChatRoomListItem[];
  };
  message?: string;
}

export const chatApiService = {
  /**
   * 채팅방 생성
   * 서버 명세(가정): POST /api/v1/chatRoom?influencer={id}&advertiser={id}
   * - body 없음, Authorization 헤더는 apiClient 인터셉터가 자동 부착
   */
  async createChatRoom(
    userId: number,
    partnerId: number,
    userRole: UserRole
  ): Promise<{ success: boolean; chatRoomId?: number; error?: string }> {
    try {
      const influencerId = userRole === 'INFLUENCER' ? userId : partnerId;
      const advertiserId = userRole === 'INFLUENCER' ? partnerId : userId;

      const res = await apiClient.post<ChatRoomResponse>(
        `/chatRoom?influencer=${influencerId}&advertiser=${advertiserId}`
      );

      if (res.data.status === 'SUCCESS') {
        return { success: true, chatRoomId: res.data.data.chatRoomId };
      }
      return { success: false, error: res.data.message ?? 'UNKNOWN_ERROR' };
    } catch (e: any) {
      console.error('채팅방 생성 API 오류:', e);
      return { success: false, error: e?.message ?? 'Unknown error' };
    }
  },

  /**
   * 채팅방 목록
   * GET /api/v1/chatRoom
   * 응답: { status: 'SUCCESS', data: { chatRooms: [...] } }
   */
  async getChatRooms(): Promise<ChatRoomListItem[]> {
    try {
      const res = await apiClient.get<ChatRoomListResponse>('/chatRoom');
      if (res.data?.status === 'SUCCESS') {
        return res.data.data.chatRooms;
      }
      console.error('채팅방 목록 조회 실패:', res.data);
      return [];
    } catch (e) {
      console.error('채팅방 목록 조회 오류:', e);
      return [];
    }
  },

  /**
   * 채팅 메시지 조회
   * 최초:   GET /api/v1/chatRoom/{chatRoomId}/message
   * 이전:   GET /api/v1/chatRoom/{chatRoomId}/message?before={cursor}&size=50
   * 복구:   GET /api/v1/chatRoom/{chatRoomId}/message?after={cursor}&size=50
   * 커서: 문자열(messageId)
   */
  async loadChatMessages(
    chatRoomId: number,
    opts?: { before?: string; after?: string; size?: number }
  ): Promise<MessagesResponse> {
    try {
      const size = opts?.size ?? 50;
      const params: Record<string, string | number> = { size };
      if (opts?.before) params.before = opts.before;
      if (opts?.after) params.after = opts.after;

      const res = await apiClient.get<MessagesResponse>(
        `/chatRoom/${chatRoomId}/message`,
        { params }
      );
      return res.data;
    } catch (e) {
      console.error('메시지 로드 실패:', e);
      return { status: 'ERROR', data: { messages: [], hasMore: false } };
    }
  },

  /**
   * 텍스트 메시지 전송
   * POST /api/v1/chatRoom/{chatRoomId}/message
   * Headers: Authorization, Content-Type: application/json
   */
  async sendTextMessage(
    chatRoomId: number,
    body: SendMessageRequest
  ): Promise<boolean> {
    try {
      const res = await apiClient.post<any>(
        `/chatRoom/${chatRoomId}/message`,
        body
      );
      return res.data?.status === 'SUCCESS';
    } catch (e) {
      console.error('메시지 전송 실패:', e);
      return false;
    }
  },

  /**
   * 파일/이미지 메시지 전송
   * POST /api/v1/chatRoom/{chatRoomId}/message  (multipart/form-data)
   * form-data: file, senderId, userRole, messageType
   */
  async sendFileMessage(
    chatRoomId: number,
    file: File,
    senderId: number,
    userRole: UserRole,
    messageType: 'IMAGE' | 'FILE'
  ): Promise<boolean> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('senderId', String(senderId));
      formData.append('userRole', userRole);
      formData.append('messageType', messageType);

      const res = await apiClient.post<any>(
        `/chatRoom/${chatRoomId}/message`,
        formData,
        {
          // Content-Type은 브라우저가 자동 설정 (boundary)
          headers: { /* empty on purpose */ },
        }
      );
      return res.data?.status === 'SUCCESS';
    } catch (e) {
      console.error('파일 업로드 실패:', e);
      return false;
    }
  },

  /**
   * 채팅방 나가기
   * DELETE /api/v1/chatRoom/{chatRoomId}
   */
  async leaveChatRoom(chatRoomId: number): Promise<boolean> {
    try {
      const res = await apiClient.delete<any>(`/chatRoom/${chatRoomId}`);
      return res.data?.status === 'SUCCESS';
    } catch (e) {
      console.error('채팅방 나가기 실패:', e);
      return false;
    }
  },
};