// 채널 연결 관련 타입 정의
import type { CategoryId } from '../category';

export interface ChannelAccount {
  accountNickname: string;
  accountUrl: string;
  accountProfileImageUrl: string;
  externalAccountId: string;
  platformTypeId: string;
  categoryTypeId?: CategoryId; // 카테고리 ID (선택적, 연결 후 설정)
}

export interface ChannelConnectResponse {
  accountNickname: string;
  accountUrl: string;
  accountProfileImageUrl: string;
  externalAccountId: string;
  platformTypeId: string;
}

export interface ConnectedChannels {
  YOUTUBE?: ChannelAccount[];
  INSTAGRAM?: ChannelAccount[];
  NAVER?: ChannelAccount[];
}

// 플랫폼 계정 등록 요청 타입
export interface PlatformAccountRequest {
  platformTypeId: string;
  accountNickname: string;
  accountUrl: string;
  accountProfileImageUrl: string;
  externalAccountId?: string;
  categoryTypeId: CategoryId;
}

// 플랫폼 계정 등록 응답 타입
export interface PlatformAccountResponse {
  status: string;
  data: any;
}
