// 채널 연결 관련 타입 정의

export interface ChannelAccount {
  accountNickname: string;
  accountUrl: string;
  accountProfileImageUrl: string;
}

export interface ChannelConnectResponse {
  YOUTUBE?: ChannelAccount[];
  INSTAGRAM?: ChannelAccount[];
  NAVER?: ChannelAccount[];
  externalAccountId: string;
}

export interface ConnectedChannels {
  'google-connect'?: ChannelAccount[];
  INSTAGRAM?: ChannelAccount[];
  NAVER?: ChannelAccount[];
  externalAccountId?: string;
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
