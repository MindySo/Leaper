import React, { useEffect, useMemo, useState } from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { useChannelBasicData } from '../../hooks/useChannelBasicData';
import { CONTENT_TYPE_LABELS } from '../../utils/contentTypeUtils';
import { getAccountViewsChart } from '../../api/channel/channel';
import type { AccountViewsData } from '../../types/dashboard';
import '../../styles/dashboard/InstagramDashboard.css';
import PopularContentWithTrends from './PopularContentWithTrends';
import AllContent from './AllContent';

const InstagramDashboard: React.FC = () => {
  const { userInfo, platformAccounts, fetchUserInfo } = useUserInfo();
  const { channelsData, getPostsByPlatform } = useChannelBasicData(platformAccounts);
  const instagramPosts = getPostsByPlatform('INSTAGRAM');
  
  // 조회수 차트 데이터 상태
  const [monthlyViewsData, setMonthlyViewsData] = useState<AccountViewsData[]>([]);
  const [isChartLoading, setIsChartLoading] = useState(false);

  useEffect(() => {
    fetchUserInfo();
  }, [fetchUserInfo]);

  // 인스타그램 계정 및 데이터
  const instagramAccount = platformAccounts.find(
    account => account.platformTypeId === 'INSTAGRAM'
  );
  const instagramData = channelsData.find(
    channel => channel.platformType === 'INSTAGRAM'
  );

  // 조회수 차트 데이터 가져오기
  useEffect(() => {
    const fetchViewsChartData = async () => {
      if (!instagramAccount?.platformAccountId) return;
      
      try {
        setIsChartLoading(true);
        const response = await getAccountViewsChart(instagramAccount.platformAccountId);
        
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
  }, [instagramAccount?.platformAccountId]);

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
          <div className="insta-card insta-chart-card">
            <h3 className="insta-card-title">인스타그램 조회수 차트</h3>
            <div className="insta-line-chart">
              {isChartLoading ? (
                <div className="insta-chart-loading">
                  <div className="insta-loading-spinner"></div>
                  <p>차트 데이터를 불러오는 중...</p>
                </div>
              ) : (
                <svg viewBox="0 0 400 200" className="insta-chart-svg">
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
                      stroke="#8B5FBF"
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
              
              <div className="insta-chart-legend">
                <div className="insta-legend-item">
                  <span
                    className="insta-legend-dot"
                    style={{ backgroundColor: '#8B5FBF' }}
                  ></span>
                  <span className="insta-legend-text">월별 조회수</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

          {/* 하단 섹션 */}
          <PopularContentWithTrends platformType="INSTAGRAM" />

      {/* 모든 컨텐츠 섹션 */}
      <AllContent platformType="INSTAGRAM" />
    </div>
  );
};

export default InstagramDashboard;
