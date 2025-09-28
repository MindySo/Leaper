import React, { useMemo } from 'react';
import { useViewsChart } from '../../../hooks/useViewsChart';
import '../../../styles/dashboard/charts/PlatformViewsChart.css';

interface PlatformViewsChartProps {
  platformAccountId?: number;
  platformType: 'YOUTUBE' | 'INSTAGRAM';
  className?: string;
}

const PlatformViewsChart: React.FC<PlatformViewsChartProps> = ({
  platformAccountId,
  platformType,
  className = ''
}) => {
  // 조회수 차트 데이터 훅 사용
  const { monthlyViewsData, isLoading, error } = useViewsChart({
    platformAccountId,
    autoFetch: !!platformAccountId
  });

  // 디버깅용 로그
  console.log('PlatformViewsChart - monthlyViewsData:', monthlyViewsData);
  console.log('PlatformViewsChart - platformAccountId:', platformAccountId);

  // 플랫폼별 색상 설정
  const chartColors = {
    YOUTUBE: ['#FF0000', '#FF6B6B', '#FF8E8E', '#FFB3B3', '#FFD6D6'],
    INSTAGRAM: ['#8B5FBF', '#A78BFA', '#C4B5FD', '#DDD6FE', '#F3E8FF']
  };

  // 조회수 차트 데이터 처리 (useMemo로 최적화)
  const chartData = useMemo(() => {
    if (!monthlyViewsData || !monthlyViewsData.length) return { points: '', months: [], maxViews: 0, minViews: 0 };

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

    // SVG 좌표 계산 (900x500 viewBox 기준)
    const chartWidth = 820; // 860 - 40 (여백)
    const chartHeight = 380; // 420 - 40 (여백)
    const startX = 40;
    const startY = 40;

    const points = sortedData.map((item, index) => {
      const x = startX + (index / (sortedData.length - 1)) * chartWidth;
      const y = startY + chartHeight - ((item.totalViews - minViews) / viewsRange) * chartHeight;
      return `${x},${y}`;
    }).join(' ');

    const months = sortedData.map((item, index) => ({
      month: `${String(new Date(item.snapshotDate).getMonth() + 1).padStart(2, '0')}`,
      x: startX + (index / (sortedData.length - 1)) * chartWidth
    }));

    return { points, months, maxViews, minViews };
  }, [monthlyViewsData]);

  if (isLoading) {
    return (
      <div className={`platform-chart-card ${className}`}>
        <div className="platform-chart-loading">
          <p>차트를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`platform-chart-card ${className}`}>
        <div className="platform-chart-error">
          <p>차트 데이터를 불러올 수 없습니다.</p>
        </div>
      </div>
    );
  }

  if (!monthlyViewsData || !monthlyViewsData.length) {
    return (
      <div className={`platform-chart-card ${className}`}>
        <div className="platform-chart-empty">
          <p>조회수 데이터가 없습니다.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`platform-chart-card ${className}`}>
      <div className="platform-chart-header">
        <h3 className="platform-chart-title">조회수 추이</h3>
        <div className="platform-chart-stats">
          <span className="platform-chart-max">
            최대: {chartData.maxViews.toLocaleString()}
          </span>
          <span className="platform-chart-min">
            최소: {chartData.minViews.toLocaleString()}
          </span>
        </div>
      </div>
      
      <div className="platform-chart-content">
        <div className="platform-chart-area">
          <div className="platform-y-axis">
            <div className="platform-y-label">조회수</div>
          </div>
          
          <div className="platform-chart-content-inner">
            <svg 
              className="platform-chart-svg" 
              viewBox="0 0 900 500" 
              preserveAspectRatio="xMidYMid meet"
            >
              {/* 그리드 라인 */}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => (
                <line
                  key={i}
                  x1="40"
                  y1={40 + i * 50}
                  x2="860"
                  y2={40 + i * 50}
                  stroke="#f0f0f0"
                  strokeWidth="1"
                />
              ))}
              
              {/* Y축 라벨 */}
              {chartData.maxViews > 0 && (
                <>
                  <text
                    x="35"
                    y="45"
                    textAnchor="end"
                    fontSize="10"
                    fill="#999"
                  >
                    {chartData.maxViews.toLocaleString()}
                  </text>
                  <text
                    x="35"
                    y="460"
                    textAnchor="end"
                    fontSize="10"
                    fill="#999"
                  >
                    {chartData.minViews.toLocaleString()}
                  </text>
                </>
              )}
              
              {/* 차트 라인 */}
              <polyline
                points={chartData.points}
                fill="none"
                stroke={chartColors[platformType][0]}
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              
              {/* 데이터 포인트 */}
              {chartData.points.split(' ').map((point, index) => {
                const [x, y] = point.split(',').map(Number);
                return (
                  <circle
                    key={index}
                    cx={x}
                    cy={y}
                    r="4"
                    fill={chartColors[platformType][0]}
                    stroke="white"
                    strokeWidth="2"
                  />
                );
              })}
              
              {/* 월별 라벨 (X축) */}
              {chartData.months.map((month, index) => (
                <text
                  key={index}
                  x={month.x}
                  y="480"
                  textAnchor="middle"
                  fontSize="11"
                  fill="#666"
                  className="platform-chart-month-label"
                >
                  {month.month}월
                </text>
              ))}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlatformViewsChart;
