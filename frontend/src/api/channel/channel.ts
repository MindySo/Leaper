import { apiClient } from '../client';
import type { ChannelPostsResponse, ChannelStatsResponse } from '../../types';

// 채널 게시물 조회
export const getChannelPosts = async (platformAccountId: number, limit: number = 3): Promise<ChannelPostsResponse> => {
  console.log(`🌐 API 호출: GET /content/platformAccount/${platformAccountId}?limit=${limit}`);
  const response = await apiClient.get(`/content/platformAccount/${platformAccountId}?limit=${limit}`);
  console.log(`📥 API 응답 (${platformAccountId}, limit=${limit}):`, response.data);
  return response.data;
};

// 채널 통계 조회
export const getChannelStats = async (platformAccountId: number): Promise<ChannelStatsResponse> => {
  const response = await apiClient.get(`/channel/${platformAccountId}/stats`);
  return response.data;
};

// 인플루언서 일일 계정 인사이트 조회
export const getDailyAccountInsight = async (influencerId: number) => {
  console.log(`🌐 API 호출: GET /insight/dailyAccountInsight/influencer/${influencerId}/today`);
  const response = await apiClient.get(`/insight/dailyAccountInsight/influencer/${influencerId}/today`);
  console.log(`📥 API 응답 (인사이트):`, response.data);
  return response.data;
};

// 나의 인기 게시물 조회
export const getDailyMyPopularContent = async (platformAccountId: number) => {
  console.log(`🌐 API 호출: GET /insight/dailyMyPopularContent/platformAccount/${platformAccountId}`);
  const response = await apiClient.get(`/insight/dailyMyPopularContent/platformAccount/${platformAccountId}`);
  console.log(`📥 API 응답 (인기 게시물):`, response.data);
  return response.data;
};