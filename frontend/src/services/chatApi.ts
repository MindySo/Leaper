import type {
  AuthResponse,
  ChatRoomResponse,
  MessagesResponse,
  SendMessageRequest
} from '../types/websocket';

const API_BASE_URL = 'http://localhost:8080';

class ChatApiService {
  private jwtToken: string | null = null;

  // JWT 토큰 생성
  async generateJwtToken(userId: number, userRole: 'INFLUENCER' | 'ADVERTISER', email: string): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/test/jwt/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          userId: userId.toString(),
          role: userRole,
          email: email
        })
      });

      const data: AuthResponse = await response.json();

      if (data.status === 'SUCCESS' && data.token) {
        this.jwtToken = data.token;
      }

      return data;
    } catch (error) {
      console.error('JWT 토큰 생성 오류:', error);
      return {
        status: 'ERROR',
        message: '인증 중 오류가 발생했습니다.'
      };
    }
  }

  // 채팅방 생성
  async createChatRoom(
    userId: number,
    partnerId: number,
    userRole: 'INFLUENCER' | 'ADVERTISER'
  ): Promise<{ success: boolean; chatRoomId?: number; error?: string }> {
    if (!this.jwtToken) {
      return { success: false, error: 'JWT 토큰이 없습니다.' };
    }

    try {
      const influencerId = userRole === 'INFLUENCER' ? userId : partnerId;
      const advertiserId = userRole === 'INFLUENCER' ? partnerId : userId;

      const url = `${API_BASE_URL}/api/v1/chatRoom?influencer=${influencerId}&advertiser=${advertiserId}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.jwtToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data: ChatRoomResponse = await response.json();

      if (data.status === 'SUCCESS') {
        return {
          success: true,
          chatRoomId: data.data.chatRoomId
        };
      } else {
        return {
          success: false,
          error: data.data?.errorCode || 'UNKNOWN_ERROR'
        };
      }
    } catch (error) {
      console.error('채팅방 생성 API 오류:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // 채팅 메시지 로드
  async loadChatMessages(
    chatRoomId: number,
    before?: number,
    size: number = 150
  ): Promise<MessagesResponse> {
    if (!this.jwtToken) {
      return {
        status: 'ERROR',
        data: { messages: [], hasMore: false }
      };
    }

    try {
      let url = `${API_BASE_URL}/api/v1/chatRoom/${chatRoomId}/message?size=${size}`;
      if (before) {
        url += `&before=${before}`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.jwtToken}`,
          'Content-Type': 'application/json'
        }
      });

      const data: MessagesResponse = await response.json();
      return data;
    } catch (error) {
      console.error('메시지 로드 실패:', error);
      return {
        status: 'ERROR',
        data: { messages: [], hasMore: false }
      };
    }
  }

  // 텍스트 메시지 전송
  async sendTextMessage(chatRoomId: number, request: SendMessageRequest): Promise<boolean> {
    if (!this.jwtToken) {
      console.error('JWT 토큰이 없습니다.');
      return false;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/chatRoom/${chatRoomId}/message`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.jwtToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        console.error('메시지 전송에 실패했습니다.');
        return false;
      }

      const result = await response.json();
      return result.status === 'SUCCESS';
    } catch (error) {
      console.error('메시지 전송 실패:', error);
      return false;
    }
  }

  // 파일 메시지 전송
  async sendFileMessage(
    chatRoomId: number,
    file: File,
    senderId: number,
    userRole: 'INFLUENCER' | 'ADVERTISER',
    messageType: 'IMAGE' | 'FILE'
  ): Promise<boolean> {
    if (!this.jwtToken) {
      console.error('JWT 토큰이 없습니다.');
      return false;
    }

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('senderId', senderId.toString());
      formData.append('userRole', userRole);
      formData.append('messageType', messageType);

      const response = await fetch(`${API_BASE_URL}/api/v1/chatRoom/${chatRoomId}/message`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.jwtToken}`
        },
        body: formData
      });

      const result = await response.json();
      return result.status === 'SUCCESS';
    } catch (error) {
      console.error('파일 업로드 실패:', error);
      return false;
    }
  }

  // 채팅방 나가기
  async leaveChatRoom(chatRoomId: number): Promise<boolean> {
    if (!this.jwtToken) {
      console.error('JWT 토큰이 없습니다.');
      return false;
    }

    try {
      const url = `${API_BASE_URL}/api/v1/chatRoom/${chatRoomId}`;
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.jwtToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return data.status === 'SUCCESS';
    } catch (error) {
      console.error('채팅방 나가기 실패:', error);
      return false;
    }
  }

  // JWT 토큰 getter
  getJwtToken(): string | null {
    return this.jwtToken;
  }

  // JWT 토큰 setter
  setJwtToken(token: string): void {
    this.jwtToken = token;
  }

  // 채팅방 목록 가져오기
  async getChatRooms(): Promise<any[]> {
    if (!this.jwtToken) {
      console.error('JWT 토큰이 없습니다.');
      return [];
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/chatRoom`, {
        headers: {
          'Authorization': `Bearer ${this.jwtToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.status === 'SUCCESS') {
        return data.data || [];
      } else {
        console.error('채팅방 목록 조회 실패:', data);
        return [];
      }
    } catch (error) {
      console.error('채팅방 목록 조회 오류:', error);
      return [];
    }
  }
}

// 싱글톤 인스턴스
export const chatApiService = new ChatApiService();