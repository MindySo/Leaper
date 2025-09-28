import React, { useState, useEffect } from 'react';
import { insightApi } from '../../api/insight';
import type { PopularContentItem, PopularInfluencerItem, TrendingContentItem, TrendingInfluencerItem } from '../../api/insight';
import { useUserInfo } from '../../hooks/useUserInfo';
import '../../styles/dashboard/InstagramTrends.css';

const InstagramTrends: React.FC = () => {
  const [popularContents, setPopularContents] = useState<PopularContentItem[]>([]);
  const [popularInfluencers, setPopularInfluencers] = useState<PopularInfluencerItem[]>([]);
  const [trendingContents, setTrendingContents] = useState<TrendingContentItem[]>([]);
  const [trendingInfluencers, setTrendingInfluencers] = useState<TrendingInfluencerItem[]>([]);
  const [loading, setLoading] = useState(true);

  const { platformAccounts } = useUserInfo();

  useEffect(() => {
    const fetchPopularData = async () => {
      try {
        setLoading(true);

        // Instagram 계정에서 categoryTypeId 찾기 (기본값 1)
        const instagramAccount = platformAccounts?.find(account => account.platformTypeId === 'INSTAGRAM');
        const categoryTypeId = instagramAccount?.categoryTypeId || 1;

        console.log('Instagram 카테고리 ID:', categoryTypeId);

        // API 호출을 개별적으로 처리해서 하나가 실패해도 다른 건 성공할 수 있게 함
        const [contents, influencers, trendingContent, trendingInfluencer] = await Promise.allSettled([
          insightApi.getDailyPopularContent('INSTAGRAM', categoryTypeId),
          insightApi.getDailyPopularInfluencer('INSTAGRAM', categoryTypeId),
          insightApi.getDailyTrendingContent('INSTAGRAM', categoryTypeId),
          insightApi.getDailyTrendingInfluencer('INSTAGRAM', categoryTypeId),
        ]);

        if (contents.status === 'fulfilled') {
          setPopularContents(contents.value);
        } else {
          console.error('인기 콘텐츠 조회 실패:', contents.reason);
        }

        if (influencers.status === 'fulfilled') {
          setPopularInfluencers(influencers.value);
        } else {
          console.error('인기 인플루언서 조회 실패:', influencers.reason);
        }

        if (trendingContent.status === 'fulfilled') {
          setTrendingContents(trendingContent.value);
        } else {
          console.error('트렌딩 콘텐츠 조회 실패:', trendingContent.reason);
        }

        if (trendingInfluencer.status === 'fulfilled') {
          setTrendingInfluencers(trendingInfluencer.value);
        } else {
          console.error('트렌딩 인플루언서 조회 실패:', trendingInfluencer.reason);
        }
      } catch (error) {
        console.error('인기 데이터 조회 실패:', error);
      } finally {
        setLoading(false);
      }
    };

    // platformAccounts가 존재하고 Instagram 계정이 있을 때만 API 호출
    if (platformAccounts && platformAccounts.length > 0) {
      fetchPopularData();
    }
  }, [platformAccounts?.length]); // platformAccounts 배열의 길이만 의존성으로 설정

  if (loading) {
    return (
      <div className="instagram-trends">
        <div className="trends-content">
          <div className="trends-loading">인기 콘텐츠를 불러오는 중...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="instagram-trends">
      <div className="trends-content">
        <div className="trends-grid">
          <div className="trend-category">
            <div className="trend-header">
              <span className="trend-icon">👑</span>
              <span className="trend-title">인기있는 콘텐츠</span>
            </div>
            <div className="trend-items">
              {popularContents.length > 0 ? (
                popularContents.slice(0, 3).map((content) => (
                  <div 
                    key={content.contentId} 
                    className="trend-item trend-item-clickable"
                    onClick={() => window.open(content.contentUrl, '_blank')}
                    style={{ cursor: 'pointer' }}
                    title="클릭하여 콘텐츠 보기"
                  >
                    <span className="trend-keyword">{content.accountNickname}</span>
                    <span className="trend-desc">{content.title.length > 15 ? content.title.substring(0, 15) + '...' : content.title}</span>
                  </div>
                ))
              ) : (
                <div className="trend-item">
                  <span className="trend-keyword">데이터 없음</span>
                  <span className="trend-desc">인기 콘텐츠가 없습니다</span>
                </div>
              )}
            </div>
          </div>

          <div className="trend-category">
            <div className="trend-header">
              <span className="trend-icon">👑</span>
              <span className="trend-title">인기있는 인플루언서</span>
            </div>
            <div className="trend-items">
              {popularInfluencers.length > 0 ? (
                popularInfluencers.slice(0, 3).map((influencer) => (
                  <div 
                    key={influencer.influencerId} 
                    className="trend-item trend-item-clickable"
                    onClick={() => {
                      // 인스타그램 프로필 URL 생성 (실제 사용자명이 아닐 수 있음)
                      const instagramUrl = `https://www.instagram.com/${influencer.accountNickname}/`;
                      window.open(instagramUrl, '_blank');
                    }}
                    style={{ cursor: 'pointer' }}
                    title="클릭하여 인플루언서 프로필 보기"
                  >
                    <span className="trend-keyword">{influencer.accountNickname}</span>
                    <span className="trend-desc">{influencer.totalFollowers.toLocaleString()}명</span>
                  </div>
                ))
              ) : (
                <div className="trend-item">
                  <span className="trend-keyword">데이터 없음</span>
                  <span className="trend-desc">인기 인플루언서가 없습니다</span>
                </div>
              )}
            </div>
          </div>

          <div className="trend-category">
            <div className="trend-header">
              <span className="trend-icon">🔥</span>
              <span className="trend-title">요즘 뜨는 콘텐츠</span>
            </div>
            <div className="trend-items">
              {trendingContents.length > 0 ? (
                trendingContents.slice(0, 3).map((content) => (
                  <div 
                    key={content.contentId} 
                    className="trend-item trend-item-clickable"
                    onClick={() => window.open(content.contentUrl, '_blank')}
                    style={{ cursor: 'pointer' }}
                    title="클릭하여 콘텐츠 보기"
                  >
                    <span className="trend-keyword">{content.accountNickname}</span>
                    <span className="trend-desc">{content.title.length > 10 ? content.title.substring(0, 10) + '...' : content.title}</span>
                  </div>
                ))
              ) : (
                <div className="trend-item">
                  <span className="trend-keyword">데이터 없음</span>
                  <span className="trend-desc">트렌딩 콘텐츠가 없습니다</span>
                </div>
              )}
            </div>
          </div>

          <div className="trend-category">
            <div className="trend-header">
              <span className="trend-icon">🔥</span>
              <span className="trend-title">요즘 뜨는 인플루언서</span>
            </div>
            <div className="trend-items">
              {trendingInfluencers.length > 0 ? (
                trendingInfluencers.slice(0, 3).map((influencer) => (
                  <div 
                    key={influencer.influencerId} 
                    className="trend-item trend-item-clickable"
                    onClick={() => {
                      // 인스타그램 프로필 URL 생성 (실제 사용자명이 아닐 수 있음)
                      const instagramUrl = `https://www.instagram.com/${influencer.accountNickname}/`;
                      window.open(instagramUrl, '_blank');
                    }}
                    style={{ cursor: 'pointer' }}
                    title="클릭하여 인플루언서 프로필 보기"
                  >
                    <span className="trend-keyword">{influencer.accountNickname}</span>
                    <span className="trend-desc">{influencer.totalFollowers.toLocaleString()}명</span>
                  </div>
                ))
              ) : (
                <div className="trend-item">
                  <span className="trend-keyword">데이터 없음</span>
                  <span className="trend-desc">트렌딩 인플루언서가 없습니다</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstagramTrends;