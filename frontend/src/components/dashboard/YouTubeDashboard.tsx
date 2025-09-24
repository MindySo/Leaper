import React, { useEffect, useMemo } from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { useChannelData } from '../../hooks/useChannelData';
import '../../styles/dashboard/YouTubeDashboard.css';
import MyPopularContent from './MyPopularContent';
import YouTubeTrends from './YouTubeTrends';
import AllContent from './AllContent';

const YouTubeDashboard: React.FC = () => {
  const { userInfo, platformAccounts, fetchUserInfo } = useUserInfo();
  const { channelsData, getPostsByPlatform } = useChannelData(platformAccounts);
  const youtubePosts = getPostsByPlatform('YOUTUBE');

  useEffect(() => {
    fetchUserInfo();
  }, [fetchUserInfo]);

  // 유튜브 계정 및 데이터
  const youtubeAccount = platformAccounts.find(
    account => account.platformTypeId === 'YOUTUBE'
  );
  const youtubeData = channelsData.find(
    channel => channel.platformType === 'YOUTUBE'
  );

  // 상수 정의 (컴포넌트 외부로 이동 가능)
  const CHART_COLORS = ['#FF0000', '#FF6B6B', '#FF8E8E', '#FFB3B3', '#FFD6D6'];
  const TYPE_LABELS: Record<string, string> = {
    'VIDEO_SHORT': '숏츠',
    'VIDEO_LONG': '긴 영상',
    'POST': '포스트',
    'BLOG': '블로그'
  };

  // contentType 분석 함수 (useMemo로 최적화)
  const contentAnalysis = useMemo(() => {
    const typeCount: Record<string, number> = {};
    
    youtubePosts.forEach(post => {
      const type = post.contentType;
      typeCount[type] = (typeCount[type] || 0) + 1;
    });

    const total = youtubePosts.length;
    const analysis = Object.entries(typeCount).map(([type, count]) => ({
      type,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0
    }));

    return analysis.sort((a, b) => b.count - a.count);
  }, [youtubePosts]);

  return (
    <div className="youtube-dash-container">
      <div className="youtube-dash-layout">
        {/* 왼쪽: 4개 카드 2x2 그리드 */}
        <div className="youtube-dash-left">
          {/* 프로필 이미지 카드 */}
          <div className="youtube-card youtube-image-card">
            {youtubeAccount?.accountProfileImageUrl || userInfo?.influencerProfileImageUrl ? (
              <img
                src={
                  youtubeAccount?.accountProfileImageUrl ||
                  userInfo?.influencerProfileImageUrl
                }
                alt="프로필 이미지"
                className="youtube-profile-img"
              />
            ) : (
              <div className="youtube-no-image">이미지 없음</div>
            )}
          </div>

          {/* 프로필 정보 카드 */}
          <div className="youtube-card youtube-info-card">
            <h2 className="youtube-profile-name">
              {youtubeAccount?.accountNickname ||
                userInfo?.nickname ||
                'Unknown'}
            </h2>
            <p className="youtube-profile-category">
              {userInfo?.bio || 'IT 크리에이터'}
            </p>
            <div className="youtube-stats">
              <div className="youtube-stat">
                <span className="youtube-stat-label">구독자</span>
                <span className="youtube-stat-value">
                  {youtubeData?.stats?.totalSubscribers?.toLocaleString() || '0'}
                </span>
              </div>
              <div className="youtube-stat">
                <span className="youtube-stat-label">조회수</span>
                <span className="youtube-stat-value">
                  {youtubeData?.stats?.totalViews?.toLocaleString() || '0'}
                </span>
              </div>
              <div className="youtube-stat">
                <span className="youtube-stat-label">동영상</span>
                <span className="youtube-stat-value">
                  {youtubeData?.stats?.totalPosts?.toLocaleString() || '0'}
                </span>
              </div>
            </div>
          </div>

          {/* 호감도 수준 카드 */}
          <div className="youtube-card youtube-favorability-card">
            <h3 className="youtube-card-title">호감도 수준</h3>
            <div className="youtube-score-section">
              <div className="youtube-score-display">
                <span className="youtube-score-number">
                  {youtubeData?.stats?.likeScore || 0}
                </span>
                <span className="youtube-score-unit">점</span>
              </div>
              <div className="youtube-score-bar">
                <div
                  className="youtube-score-fill"
                  style={{ 
                    height: `${Math.min((youtubeData?.stats?.likeScore || 0), 100)}%` 
                  }}
                ></div>
              </div>
            </div>
            <p className="youtube-score-desc">
              {(() => {
                const score = youtubeData?.stats?.likeScore || 0;
                if (score >= 80) return '내 동영상의 호감도가 매우 높습니다';
                if (score >= 60) return '내 동영상의 호감도가 높은 편입니다';
                if (score >= 40) return '내 동영상의 호감도가 보통입니다';
                return '내 동영상의 호감도를 높여보세요';
              })()}
            </p>
          </div>

          {/* 컨텐츠 유형 분석 카드 */}
          <div className="youtube-card youtube-content-card">
            <h3 className="youtube-card-title">컨텐츠 유형 분석</h3>
            <div className="youtube-chart-container">
              <div className="youtube-donut-chart">
                <svg viewBox="0 0 100 100" className="youtube-pie-chart">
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
              <div className="youtube-chart-legend">
                {contentAnalysis.length > 0 ? (
                  contentAnalysis.map((item, index) => (
                    <div key={item.type} className="youtube-legend-item">
                      <span
                        className="youtube-legend-dot"
                        style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                      ></span>
                      <span className="youtube-legend-text">{TYPE_LABELS[item.type] || item.type}</span>
                      <span className="youtube-legend-percent">{item.percentage}%</span>
                    </div>
                  ))
                ) : (
                  <div className="youtube-legend-item">
                    <span className="youtube-legend-text">데이터가 없습니다</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 오른쪽: 차트 영역 */}
        <div className="youtube-dash-right">
          <div className="youtube-card youtube-chart-card">
            <h3 className="youtube-card-title">유튜브 조회수 차트</h3>
            <div className="youtube-line-chart">
              <svg viewBox="0 0 400 200" className="youtube-chart-svg">
                {/* 그리드 라인 */}
                {[0, 1, 2, 3, 4].map(i => (
                  <line
                    key={i}
                    x1="40"
                    y1={40 + i * 30}
                    x2="360"
                    y2={40 + i * 30}
                    stroke="#f0f0f0"
                    strokeWidth="1"
                  />
                ))}
                <polyline
                  fill="none"
                  stroke="#FF0000"
                  strokeWidth="2"
                  points="40,160 70,150 100,140 130,130 160,120 190,110 220,100 250,90 280,80 310,70 340,60 360,50"
                />
                {['01','02','03','04','05','06','07','08','09','10','11','12'].map((month, index) => (
                  <text
                    key={index}
                    x={40 + index * 27}
                    y="195"
                    textAnchor="middle"
                    fontSize="10"
                    fill="#666"
                  >
                    {month}
                  </text>
                ))}
              </svg>
              <div className="youtube-chart-legend">
                <div className="youtube-legend-item">
                  <span
                    className="youtube-legend-dot"
                    style={{ backgroundColor: '#FF0000' }}
                  ></span>
                  <span className="youtube-legend-text">유튜브</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 하단 섹션 */}
      <div className="youtube-bottom-section">
        <MyPopularContent platformType="YOUTUBE" />
        <YouTubeTrends />
      </div>

      {/* 모든 컨텐츠 섹션 */}
      <AllContent platformType="YOUTUBE" />
    </div>
  );
};

export default YouTubeDashboard;