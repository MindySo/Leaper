
// 요청 바디 타입
export interface SearchRequest {
  keyword?: string | null;
  platform?: number | null;
  category?: number | null;
  contentType?: number | null;
  minFollowers?: number | null;
  maxFollowers?: number | null;
}

// 응답 타입
export interface SearchResponse {
  items: Array<{
    id: number;
    nickname: string;
    profileImage?: string;
    accounts: Array<{
      platform: string;
      accountName: string;
      channelName?: string;
      count?: number;
      category?: string;
      imageUrl?: string;
    }>;
  }>;
  total?: number;
}
