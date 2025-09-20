// 채널 연결 관련 타입 정의

export interface ChannelAccount {
  accountNickname: string;
  accountUrl: string;
  accountProfileImageUrl: string;
  externalAccountId: string;
  platformTypeId: string;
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
}

// 플랫폼 계정 등록 응답 타입
export interface PlatformAccountResponse {
  status: string;
  data: any;
}
