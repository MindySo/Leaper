import React, { useEffect, useMemo, useState } from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { useChannelBasicData } from '../../hooks/useChannelBasicData';
import { CONTENT_TYPE_LABELS } from '../../utils/contentTypeUtils';
import { getAccountViewsChart } from '../../api/channel/channel';
import type { AccountViewsData } from '../../types/dashboard';
import '../../styles/dashboard/YouTubeDashboard.css';
import PopularContentWithTrends from './PopularContentWithTrends';
import AllContent from './AllContent';

const YouTubeDashboard: React.FC = () => {
  const { userInfo, platformAccounts, fetchUserInfo } = useUserInfo();
  const { channelsData, getPostsByPlatform } = useChannelBasicData(platformAccounts);
  const youtubePosts = getPostsByPlatform('YOUTUBE');
  
  // 조회수 차트 데이터 상태
  const [monthlyViewsData, setMonthlyViewsData] = useState<AccountViewsData[]>([]);
  const [isChartLoading, setIsChartLoading] = useState(false);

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

  // 조회수 차트 데이터 가져오기
  useEffect(() => {
    const fetchViewsChartData = async () => {
      if (!youtubeAccount?.platformAccountId) return;
      
      try {
        setIsChartLoading(true);
        const response = await getAccountViewsChart(youtubeAccount.platformAccountId);
        
        if (response.status === 'SUCCESS' && response.data?.monthlyAccountViews) {
          setMonthlyViewsData(response.data.monthlyAccountViews);
        } else {
          console.error('조회수 차트 데이터 조회 실패:', response);
        }
      } catch (error) {
        console.error('조회수 차트 API 오류:', error);
        setMonthlyViewsData([]);
      } finally {
        setIsChartLoading(false);
      }
    };

    fetchViewsChartData();
  }, [youtubeAccount?.platformAccountId]);

  // 상수 정의 (컴포넌트 외부로 이동 가능)
  const CHART_COLORS = ['#FF0000', '#FF6B6B', '#FF8E8E', '#FFB3B3', '#FFD6D6'];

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

  // 조회수 차트 데이터 처리 (useMemo로 최적화)
  const chartData = useMemo(() => {
    if (!monthlyViewsData.length) return { points: '', months: [] };

    // 데이터를 날짜순으로 정렬
    const sortedData = [...monthlyViewsData].sort((a, b) => 
      new Date(a.snapshotDate).getTime() - new Date(b.snapshotDate).getTime()
    );

    // 데이터가 1개인 경우 처리
    if (sortedData.length === 1) {
      const item = sortedData[0];
      const x = 200; // 중앙
      const y = 100; // 중앙
      return {
        points: `${x},${y}`,
        months: [{
          month: `${String(new Date(item.snapshotDate).getMonth() + 1).padStart(2, '0')}`,
          x: 200
        }],
        maxViews: item.totalViews,
        minViews: item.totalViews
      };
    }

    // 최대 조회수 찾기 (Y축 스케일링용)
    const maxViews = Math.max(...sortedData.map(item => item.totalViews));
    const minViews = Math.min(...sortedData.map(item => item.totalViews));
    const viewsRange = maxViews - minViews || 1;

    // SVG 좌표 계산 (400x200 viewBox 기준)
    const chartWidth = 320; // 360 - 40 (여백)
    const chartHeight = 120; // 160 - 40 (여백)
    const startX = 40;
    const startY = 40;

    const points = sortedData.map((item, index) => {
      const x = startX + (index / (sortedData.length - 1)) * chartWidth;
      const y = startY + chartHeight - ((item.totalViews - minViews) / viewsRange) * chartHeight;
      return `${x},${y}`;
    }).join(' ');

    // 월 표시용 데이터
    const months = sortedData.map(item => {
      const date = new Date(item.snapshotDate);
      return {
        month: `${String(date.getMonth() + 1).padStart(2, '0')}`,
        x: startX + (sortedData.indexOf(item) / (sortedData.length - 1)) * chartWidth
      };
    });

    return { points, months, maxViews, minViews };
  }, [monthlyViewsData]);

  return (
    <div className="youtube-dash-container">
      <div className="youtube-dash-layout">
        {/* 왼쪽: 4개 카드 2x2 그리드 */}
        <div className="youtube-dash-left">
          {/* 프로필 이미지 카드 */}
          <div className="youtube-card youtube-image-card">
            {youtubeAccount?.accountProfileImageUrl || 
             (userInfo && 'influencerProfileImageUrl' in userInfo ? userInfo.influencerProfileImageUrl : null) ? (
              <img
                src={
                  youtubeAccount?.accountProfileImageUrl ||
                  (userInfo && 'influencerProfileImageUrl' in userInfo ? userInfo.influencerProfileImageUrl : '')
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
                (userInfo && 'nickname' in userInfo ? userInfo.nickname : 
                 userInfo && 'brandName' in userInfo ? userInfo.brandName : 'Unknown')}
            </h2>
            <p className="youtube-profile-category">
              {(userInfo && 'bio' in userInfo ? userInfo.bio : 
                userInfo && 'companyName' in userInfo ? userInfo.companyName : 'IT 크리에이터')}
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
                      <span className="youtube-legend-text">{CONTENT_TYPE_LABELS[item.type] || item.type}</span>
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
              {isChartLoading ? (
                <div className="youtube-chart-loading">
                  <div className="youtube-loading-spinner"></div>
                  <p>차트 데이터를 불러오는 중...</p>
                </div>
              ) : (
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
                  
                  {/* 실제 데이터 차트 */}
                  {chartData.points && (
                    <polyline
                      fill="none"
                      stroke="#FF0000"
                      strokeWidth="3"
                      points={chartData.points}
                    />
                  )}
                  
                  {/* 월 표시 */}
                  {chartData.months.map((monthData, index) => (
                    <text
                      key={index}
                      x={monthData.x}
                      y="195"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#666"
                    >
                      {monthData.month}
                    </text>
                  ))}
                  
                  {/* Y축 라벨 (최대/최소 조회수) */}
                  {chartData.maxViews && (
                    <>
                      <text
                        x="35"
                        y="45"
                        textAnchor="end"
                        fontSize="8"
                        fill="#999"
                      >
                        {chartData.maxViews.toLocaleString()}
                      </text>
                      <text
                        x="35"
                        y="165"
                        textAnchor="end"
                        fontSize="8"
                        fill="#999"
                      >
                        {chartData.minViews.toLocaleString()}
                      </text>
                    </>
                  )}
                </svg>
              )}
              
              <div className="youtube-chart-legend">
                <div className="youtube-legend-item">
                  <span
                    className="youtube-legend-dot"
                    style={{ backgroundColor: '#FF0000' }}
                  ></span>
                  <span className="youtube-legend-text">월별 조회수</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 하단 섹션 */}
      <PopularContentWithTrends platformType="YOUTUBE" />

      {/* 모든 컨텐츠 섹션 */}
      <AllContent platformType="YOUTUBE" />
    </div>
  );
};

export default YouTubeDashboard;