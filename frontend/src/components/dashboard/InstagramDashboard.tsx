import React, { useEffect, useMemo } from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { useChannelBasicData } from '../../hooks/useChannelBasicData';
import { CONTENT_TYPE_LABELS } from '../../utils/contentTypeUtils';
import '../../styles/dashboard/InstagramDashboard.css';
import PopularContentWithTrends from './PopularContentWithTrends';
import AllContent from './AllContent';
import PlatformViewsChart from './charts/PlatformViewsChart';

const InstagramDashboard: React.FC = () => {
  const { userInfo, platformAccounts, fetchUserInfo } = useUserInfo();
  const { channelsData, getPostsByPlatform } = useChannelBasicData(platformAccounts, 'INSTAGRAM');
  const instagramPosts = getPostsByPlatform('INSTAGRAM');
  
  // 인스타그램 계정 및 데이터
  const instagramAccount = platformAccounts.find(
    account => account.platformTypeId === 'INSTAGRAM'
  );

  useEffect(() => {
    fetchUserInfo();
  }, [fetchUserInfo]);

  const instagramData = channelsData.find(
    channel => channel.platformType === 'INSTAGRAM'
  );

  // 상수 정의 (컴포넌트 외부로 이동 가능)
  const CHART_COLORS = ['#8B5FBF', '#A78BFA', '#C4B5FD', '#DDD6FE', '#F3E8FF'];

  // contentType 분석 함수 (useMemo로 최적화)
  const contentAnalysis = useMemo(() => {
    const typeCount: Record<string, number> = {};
    
    instagramPosts.forEach(post => {
      const type = post.contentType;
      typeCount[type] = (typeCount[type] || 0) + 1;
    });

    const total = instagramPosts.length;
    const analysis = Object.entries(typeCount).map(([type, count]) => ({
      type,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0
    }));

    return analysis.sort((a, b) => b.count - a.count);
  }, [instagramPosts]);


  return (
    <div className="insta-dash-container">
      <div className="insta-dash-layout">
        {/* 왼쪽: 4개 카드 2x2 그리드 */}
        <div className="insta-dash-left">
          {/* 프로필 이미지 카드 */}
          <div className="insta-card insta-image-card">
            {instagramAccount?.accountProfileImageUrl || 
             (userInfo && 'influencerProfileImageUrl' in userInfo ? userInfo.influencerProfileImageUrl : null) ? (
              <img
                src={
                  instagramAccount?.accountProfileImageUrl ||
                  (userInfo && 'influencerProfileImageUrl' in userInfo ? userInfo.influencerProfileImageUrl : '')
                }
                alt="프로필 이미지"
                className="insta-profile-img"
              />
            ) : (
              <div className="insta-no-image">이미지 없음</div>
            )}
          </div>

          {/* 프로필 정보 카드 */}
          <div className="insta-card insta-info-card">
            <h2 className="insta-profile-name">
              {instagramAccount?.accountNickname ||
                (userInfo && 'nickname' in userInfo ? userInfo.nickname : 
                 userInfo && 'brandName' in userInfo ? userInfo.brandName : 'Unknown')}
            </h2>
            <p className="insta-profile-category">
              {(userInfo && 'bio' in userInfo ? userInfo.bio : 
                userInfo && 'companyName' in userInfo ? userInfo.companyName : 'IT 크리에이터')}
            </p>
            <div className="insta-stats">
              <div className="insta-stat">
                <span className="insta-stat-label">팔로워</span>
                <span className="insta-stat-value">
                  {instagramData?.stats?.totalFollowers?.toLocaleString() || '0'}
                </span>
              </div>
              <div className="insta-stat">
                <span className="insta-stat-label">팔로잉</span>
                <span className="insta-stat-value">
                  {instagramData?.stats?.totalFollowing?.toLocaleString() || '0'}
                </span>
              </div>
              <div className="insta-stat">
                <span className="insta-stat-label">게시물</span>
                <span className="insta-stat-value">
                  {instagramData?.stats?.totalPosts?.toLocaleString() || '0'}
                </span>
              </div>
            </div>
          </div>

          {/* 호감도 수준 카드 */}
          <div className="insta-card insta-favorability-card">
            <h3 className="insta-card-title">호감도 수준</h3>
            <div className="insta-score-section">
              <div className="insta-score-display">
                <span className="insta-score-number">
                  {instagramData?.stats?.likeScore || 0}
                </span>
                <span className="insta-score-unit">점</span>
              </div>
              <div className="insta-score-bar">
                <div
                  className="insta-score-fill"
                  style={{ 
                    height: `${Math.min((instagramData?.stats?.likeScore || 0), 100)}%` 
                  }}
                ></div>
              </div>
            </div>
            <p className="insta-score-desc">
              {(() => {
                const score = instagramData?.stats?.likeScore || 0;
                if (score >= 80) return '내 게시물의 호감도가 매우 높습니다';
                if (score >= 60) return '내 게시물의 호감도가 높은 편입니다';
                if (score >= 40) return '내 게시물의 호감도가 보통입니다';
                return '내 게시물의 호감도를 높여보세요';
              })()}
            </p>
          </div>

          {/* 컨텐츠 유형 분석 카드 */}
          <div className="insta-card insta-content-card">
            <h3 className="insta-card-title">컨텐츠 유형 분석</h3>
            <div className="insta-chart-container">
              <div className="insta-donut-chart">
                <svg viewBox="0 0 100 100" className="insta-pie-chart">
                  {contentAnalysis.length > 0 ? (
                    (() => {
                      const circumference = 2 * Math.PI * 30; // r=30
                      let offset = 0;
                      
                      return contentAnalysis.map((item, index) => {
                        const strokeDasharray = `${(item.percentage / 100) * circumference} ${circumference}`;
                        const strokeDashoffset = -offset;
                        offset += (item.percentage / 100) * circumference;
                        
                        return (
                          <circle
                            key={item.type}
                            cx="50"
                            cy="50"
                            r="30"
                            fill="none"
                            stroke={CHART_COLORS[index % CHART_COLORS.length]}
                            strokeWidth="20"
                            strokeDasharray={strokeDasharray}
                            strokeDashoffset={strokeDashoffset}
                            transform="rotate(-90 50 50)"
                          />
                        );
                      });
                    })()
                  ) : (
                    <circle
                      cx="50"
                      cy="50"
                      r="30"
                      fill="none"
                      stroke="#E5E7EB"
                      strokeWidth="20"
                    />
                  )}
                </svg>
              </div>
              <div className="insta-chart-legend">
                {contentAnalysis.length > 0 ? (
                  contentAnalysis.map((item, index) => (
                    <div key={item.type} className="insta-legend-item">
                      <span
                        className="insta-legend-dot"
                        style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                      ></span>
                      <span className="insta-legend-text">{CONTENT_TYPE_LABELS[item.type] || item.type}</span>
                      <span className="insta-legend-percent">{item.percentage}%</span>
                    </div>
                  ))
                ) : (
                  <div className="insta-legend-item">
                    <span className="insta-legend-text">데이터가 없습니다</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 오른쪽: 차트 영역 */}
        <div className="insta-dash-right">
          <PlatformViewsChart
            platformAccountId={instagramAccount?.platformAccountId}
            platformType="INSTAGRAM"
            className="insta-chart-card"
          />
        </div>
      </div>

          {/* 하단 섹션 */}
          <PopularContentWithTrends platformType="INSTAGRAM" />

      {/* 모든 컨텐츠 섹션 */}
      <AllContent 
        platformType="INSTAGRAM" 
        posts={instagramPosts}
        isLoading={false}
        error={null}
      />
    </div>
  );
};

export default InstagramDashboard;
