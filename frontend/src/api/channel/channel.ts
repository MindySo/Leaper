import { apiClient } from '../client';
import type { ChannelPostsResponse, ChannelStatsResponse, ViewsChartResponse } from '../../types';

// 채널 게시물 조회
export const getChannelPosts = async (platformAccountId: number): Promise<ChannelPostsResponse> => {
  const response = await apiClient.get(`/content/platformAccount/${platformAccountId}`);
  return response.data;
};

// 채널 통계 조회
export const getChannelStats = async (platformAccountId: number): Promise<ChannelStatsResponse> => {
  const response = await apiClient.get(`/channel/${platformAccountId}/stats`);
  return response.data;
};

// 인플루언서 일일 계정 인사이트 조회
export const getDailyAccountInsight = async (influencerId: number) => {
  const response = await apiClient.get(`/insight/dailyAccountInsight/influencer/${influencerId}/today`);
  return response.data;
};

// 나의 인기 게시물 조회
export const getDailyMyPopularContent = async (platformAccountId: number) => {
  const response = await apiClient.get(`/insight/dailyMyPopularContent/platformAccount/${platformAccountId}`);
  return response.data;
};

// 계정 조회수 차트 데이터 조회
export const getAccountViewsChart = async (platformAccountId: number): Promise<ViewsChartResponse> => {
  const response = await apiClient.get(`/insight/dailyAccountInsight/platformAccount/${platformAccountId}/view`);
  return response.data;
};