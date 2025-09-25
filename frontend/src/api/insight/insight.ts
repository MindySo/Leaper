import apiClient from '../client';

export interface PopularContentItem {
  contentId: number;
  contentRank: number;
  accountNickname: string;
  title: string;
  contentUrl: string;
}

export interface PopularContentResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    popularContents: PopularContentItem[];
  };
  code?: string | null;
}

export interface PopularInfluencerItem {
  influencerId: number;
  influencerRank: number;
  accountNickname: string;
  totalFollowers: number;
}

export interface PopularInfluencerResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    popularInfluencers: PopularInfluencerItem[];
  };
  code?: string | null;
}

export interface TrendingContentItem {
  contentId: number;
  contentRank: number;
  accountNickname: string;
  title: string;
  contentUrl: string;
}

export interface TrendingContentResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    trendingContents: TrendingContentItem[];
  };
}

export interface TrendingInfluencerItem {
  influencerId: number;
  influencerRank: number;
  accountNickname: string;
  totalFollowers: number;
}

export interface TrendingInfluencerResponse {
  status: 'SUCCESS' | 'ERROR';
  data: {
    trendingInfluencers: TrendingInfluencerItem[];
  };
}

export const insightApi = {
  /**
   * 일별 인기 콘텐츠 조회
   * GET /api/v1/insight/dailyPopularContent/content?platformType={platformType}&categoryType={categoryType}
   */
  async getDailyPopularContent(
    platformType: 'YOUTUBE' | 'INSTAGRAM' | 'NAVER',
    categoryType: number = 1
  ): Promise<PopularContentItem[]> {
    try {
      const response = await apiClient.get<PopularContentResponse>(
        `/insight/dailyPopularContent/content`,
        {
          params: {
            platformType,
            categoryType,
          },
        }
      );

      if (response.data.status === 'SUCCESS' && response.data.data?.popularContents) {
        return response.data.data.popularContents;
      }


      console.error('인기 콘텐츠 조회 실패:', response.data);
      return [];
    } catch (error) {
      console.error('인기 콘텐츠 API 오류:', error);
      return [];
    }
  },

  /**
   * 일별 인기 인플루언서 조회
   * GET /api/v1/insight/dailyPopularInfluencer/influencer?platformType={platformType}&categoryType={categoryType}
   */
  async getDailyPopularInfluencer(
    platformType: 'YOUTUBE' | 'INSTAGRAM' | 'NAVER',
    categoryType: number = 1
  ): Promise<PopularInfluencerItem[]> {
    try {
      const response = await apiClient.get<PopularInfluencerResponse>(
        `/insight/dailyPopularInfluencer/influencer`,
        {
          params: {
            platformType,
            categoryType,
          },
        }
      );

      if (response.data.status === 'SUCCESS' && response.data.data?.popularInfluencers) {
        return response.data.data.popularInfluencers;
      }

      console.error('인기 인플루언서 조회 실패:', response.data);
      return [];
    } catch (error) {
      console.error('인기 인플루언서 API 오류:', error);
      return [];
    }
  },

  /**
   * 일별 트렌딩 콘텐츠 조회
   * GET /api/v1/insight/dailyTrendingContent?platformType={platformType}&categoryType={categoryType}
   */
  async getDailyTrendingContent(
    platformType: 'YOUTUBE' | 'INSTAGRAM' | 'NAVER',
    categoryType: number = 1
  ): Promise<TrendingContentItem[]> {
    try {
      const response = await apiClient.get<TrendingContentResponse>(
        `/insight/dailyTrendingContent/content`,
        {
          params: {
            platformType,
            categoryType,
          },
        }
      );

      if (response.data.status === 'SUCCESS' && response.data.data?.trendingContents) {
        return response.data.data.trendingContents;
      }

      console.error('트렌딩 콘텐츠 조회 실패:', response.data);
      return [];
    } catch (error) {
      console.error('트렌딩 콘텐츠 API 오류:', error);
      return [];
    }
  },

  /**
   * 일별 트렌딩 인플루언서 조회
   * GET /api/v1/insight/dailyTrendingInfluencer/influencer?platformType={platformType}&categoryType={categoryType}
   */
  async getDailyTrendingInfluencer(
    platformType: 'YOUTUBE' | 'INSTAGRAM' | 'NAVER',
    categoryType: number = 1
  ): Promise<TrendingInfluencerItem[]> {
    try {
      const response = await apiClient.get<TrendingInfluencerResponse>(
        `/insight/dailyTrendingInfluencer/influencer`,
        {
          params: {
            platformType,
            categoryType,
          },
        }
      );

      if (response.data.status === 'SUCCESS' && response.data.data?.trendingInfluencers) {
        return response.data.data.trendingInfluencers;
      }

      console.error('트렌딩 인플루언서 조회 실패:', response.data);
      return [];
    } catch (error) {
      console.error('트렌딩 인플루언서 API 오류:', error);
      return [];
    }
  },
};