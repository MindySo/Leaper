import { apiClient } from '../client';
import type { ChannelPostsResponse, ChannelStatsResponse } from '../../types';

// 채널 게시물 조회
export const getChannelPosts = async (platformAccountId: number): Promise<ChannelPostsResponse> => {
  console.log(`🌐 API 호출: GET /content/platformAccount/${platformAccountId}`);
  const response = await apiClient.get(`/content/platformAccount/${platformAccountId}`);
  console.log(`📥 API 응답 (${platformAccountId}):`, response.data);
  return response.data;
};

// 채널 통계 조회
export const getChannelStats = async (platformAccountId: number): Promise<ChannelStatsResponse> => {
  const response = await apiClient.get(`/channel/${platformAccountId}/stats`);
  return response.data;
};
