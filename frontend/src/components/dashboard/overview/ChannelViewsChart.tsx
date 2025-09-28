import React, { useMemo, useState, useEffect } from 'react';
import { useInfluencerViewsChart } from '../../../hooks/useViewsChart';
import { getDailyTypeInsight } from '../../../api/channel/channel';
import type { TypeInsightResponse } from '../../../types/dashboard';
import '../../../styles/dashboard/ChannelViewsChart.css';

interface ChartData {
  month: string;
  instagram: number;
  youtube: number;
  blog: number;
}

type ChartType = 'line' | 'bar' | 'area';
type ChartCategory = 'total-views' | 'shorts';

const ChannelViewsChart: React.FC = () => {
  // 차트 타입 상태
  const [chartType, setChartType] = useState<ChartType>('line');
  // 차트 카테고리 상태 (전체 조회수 vs 숏비디오)
  const [chartCategory, setChartCategory] = useState<ChartCategory>('total-views');
  
  // 인플루언서 ID 가져오기
  const influencerId = localStorage.getItem('influencerId');
  
  // 인플루언서 종합 조회수 차트 데이터 가져오기
  const { monthlyViewsData, isLoading, error } = useInfluencerViewsChart({
    influencerId: influencerId ? parseInt(influencerId) : undefined,
    autoFetch: !!influencerId
  });

  // 차트 데이터 처리
  const chartData = useMemo(() => {
    if (!monthlyViewsData || monthlyViewsData.length === 0) {
      return [];
    }

    // 최근 12개월 데이터로 변환
    const monthlyData: ChartData[] = [];
    const currentDate = new Date();
    
    for (let i = 11; i >= 0; i--) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const month = String(date.getMonth() + 1).padStart(2, '0');
      
      let instagram = 0;
      let youtube = 0;
      let blog = 0;
      
      // 해당 월의 데이터 찾기
      const monthData = monthlyViewsData.filter(data => 
        data.snapshotDate.startsWith(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`)
      );
      
      monthData.forEach(data => {
        switch (data.platformTypeId) {
          case 'INSTAGRAM':
            instagram = data.totalViews;
            break;
          case 'YOUTUBE':
            youtube = data.totalViews;
            break;
          case 'NAVER':
            blog = data.totalViews;
            break;
        }
      });
      
      monthlyData.push({
        month,
        instagram,
        youtube,
        blog
      });
    }
    
    return monthlyData;
  }, [monthlyViewsData]);

  // 숏비디오 데이터 상태
  const [shortsData, setShortsData] = useState<ChartData[]>([]);
  const [isShortsLoading, setIsShortsLoading] = useState(false);
  const [shortsError, setShortsError] = useState<string | null>(null);

  // 숏비디오 데이터 가져오기
  useEffect(() => {
    if (!influencerId) return;

    const fetchShortsData = async () => {
      setIsShortsLoading(true);
      setShortsError(null);
      
      try {
        const response: TypeInsightResponse = await getDailyTypeInsight(parseInt(influencerId), 'VIDEO_SHORT');
        
        if (response.status === 'SUCCESS' && response.data.monthlyTypeInsights && response.data.monthlyTypeInsights.length > 0) {
          
          // 월별 데이터를 차트 형식으로 변환
          const monthlyData: ChartData[] = [];
          const currentDate = new Date();
          
          // 최근 12개월 데이터 생성
          for (let i = 11; i >= 0; i--) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const yearMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            
            let instagram = 0;
            let youtube = 0;
            let blog = 0;
            
            // 해당 월의 데이터 찾기
            const monthData = response.data.monthlyTypeInsights.filter(data => 
              data.snapshotDate.startsWith(yearMonth)
            );
            
            
            // 각 플랫폼별로 해당 월의 최신 데이터 사용
            const platformTotals: { [key: string]: number } = {};
            const latestDataByPlatform: { [key: string]: any } = {};
            
            // 각 플랫폼별로 가장 최근 날짜의 데이터를 찾기
            monthData.forEach(data => {
              const platform = data.platformTypeId;
              const snapshotDate = new Date(data.snapshotDate);
              
              if (!latestDataByPlatform[platform] || 
                  snapshotDate > new Date(latestDataByPlatform[platform].snapshotDate)) {
                latestDataByPlatform[platform] = data;
              }
            });
            
            // 각 플랫폼의 최신 데이터에서 monthViews 사용
            Object.keys(latestDataByPlatform).forEach(platform => {
              const data = latestDataByPlatform[platform];
              platformTotals[platform] = data.monthViews || 0;
            });
            
            // 플랫폼별 데이터 할당
            instagram = platformTotals['INSTAGRAM'] || 0;
            youtube = platformTotals['YOUTUBE'] || 0;
            blog = platformTotals['NAVER'] || 0;
            
            
            monthlyData.push({
              month,
              instagram,
              youtube,
              blog
            });
          }
          
          setShortsData(monthlyData);
        } else {
          setShortsData([]);
        }
      } catch (error) {
        console.error('숏비디오 데이터 가져오기 실패:', error);
        setShortsError('숏비디오 데이터를 불러올 수 없습니다.');
        setShortsData([]);
      } finally {
        setIsShortsLoading(false);
      }
    };

    fetchShortsData();
  }, [influencerId]);

  // 현재 선택된 카테고리에 따른 데이터
  const currentData = chartCategory === 'total-views' ? chartData : shortsData;

  const maxValue = useMemo(() => {
    if (currentData.length === 0) return 1;
    return Math.max(...currentData.map(d => Math.max(d.instagram, d.youtube, d.blog)));
  }, [currentData]);

  // 각 플랫폼별 데이터가 있는지 확인
  const platformData = useMemo(() => {
    const hasInstagram = currentData.some(d => d.instagram > 0);
    const hasYoutube = currentData.some(d => d.youtube > 0);
    const hasBlog = currentData.some(d => d.blog > 0);
    
    
    return {
      instagram: hasInstagram,
      youtube: hasYoutube,
      blog: hasBlog
    };
  }, [currentData, chartCategory]);

  // 막대 차트 렌더링 함수
  const renderBarChart = () => {
    const barWidth = 520 / (currentData.length * 3); // 3개 플랫폼을 위한 너비
    const barSpacing = barWidth * 0.2; // 막대 간격
    
    return (
      <>
        {/* 인스타그램 막대 */}
        {platformData.instagram && currentData.map((d, i) => (
          <rect
            key={`instagram-bar-${i}`}
            x={40 + (i / (currentData.length - 1)) * 520 - barWidth * 1.5}
            y={260 - (d.instagram / maxValue) * 220}
            width={barWidth - barSpacing}
            height={(d.instagram / maxValue) * 220}
            fill="#C13584"
            opacity="0.8"
          />
        ))}
        
        {/* 유튜브 막대 */}
        {platformData.youtube && currentData.map((d, i) => (
          <rect
            key={`youtube-bar-${i}`}
            x={40 + (i / (currentData.length - 1)) * 520 - barWidth * 0.5}
            y={260 - (d.youtube / maxValue) * 220}
            width={barWidth - barSpacing}
            height={(d.youtube / maxValue) * 220}
            fill="#FF2E31"
            opacity="0.8"
          />
        ))}
        
        {/* 블로그 막대 */}
        {platformData.blog && currentData.map((d, i) => (
          <rect
            key={`blog-bar-${i}`}
            x={40 + (i / (currentData.length - 1)) * 520 + barWidth * 0.5}
            y={260 - (d.blog / maxValue) * 220}
            width={barWidth - barSpacing}
            height={(d.blog / maxValue) * 220}
            fill="#03C75A"
            opacity="0.8"
          />
        ))}
      </>
    );
  };

  // 영역 차트 렌더링 함수
  const renderAreaChart = () => {
    return (
      <>
        {/* 인스타그램 영역 */}
        {currentData.length > 0 && platformData.instagram && (
          <polygon
            points={`40,260 ${currentData.map((d, i) => 
              `${40 + (i / (currentData.length - 1)) * 520},${260 - (d.instagram / maxValue) * 220}`
            ).join(' ')} 560,260`}
            fill="#C13584"
            opacity="0.3"
          />
        )}
        
        {/* 유튜브 영역 */}
        {currentData.length > 0 && platformData.youtube && (
          <polygon
            points={`40,260 ${currentData.map((d, i) => 
              `${40 + (i / (currentData.length - 1)) * 520},${260 - (d.youtube / maxValue) * 220}`
            ).join(' ')} 560,260`}
            fill="#FF2E31"
            opacity="0.3"
          />
        )}
        
        {/* 블로그 영역 */}
        {currentData.length > 0 && platformData.blog && (
          <polygon
            points={`40,260 ${currentData.map((d, i) => 
              `${40 + (i / (currentData.length - 1)) * 520},${260 - (d.blog / maxValue) * 220}`
            ).join(' ')} 560,260`}
            fill="#03C75A"
            opacity="0.3"
          />
        )}
      </>
    );
  };

  // 로딩 상태 확인
  const isCurrentLoading = chartCategory === 'total-views' ? isLoading : isShortsLoading;
  const currentError = chartCategory === 'total-views' ? error : shortsError;

  if (isCurrentLoading) {
    return (
      <div className="channel-views-chart">
        <div className="chart-header">
          <div className="chart-title-section">
            <h3 className="chart-title">
              {chartCategory === 'total-views' ? '채널 별 조회수 비교차트' : '채널 별 숏비디오 비교차트'}
            </h3>
            <div className="chart-navigation">
              <button 
                className={`nav-btn ${chartCategory === 'total-views' ? 'active' : ''}`}
                onClick={() => setChartCategory('total-views')}
              >
                전체 조회수
              </button>
              <button 
                className={`nav-btn ${chartCategory === 'shorts' ? 'active' : ''}`}
                onClick={() => setChartCategory('shorts')}
              >
                숏비디오
              </button>
            </div>
          </div>
        </div>
        <div className="chart-loading">
          <div className="loading-spinner"></div>
          <p>차트 데이터를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (currentError) {
    return (
      <div className="channel-views-chart">
        <div className="chart-header">
          <div className="chart-title-section">
            <h3 className="chart-title">
              {chartCategory === 'total-views' ? '채널 별 조회수 비교차트' : '채널 별 숏비디오 비교차트'}
            </h3>
            <div className="chart-navigation">
              <button 
                className={`nav-btn ${chartCategory === 'total-views' ? 'active' : ''}`}
                onClick={() => setChartCategory('total-views')}
              >
                전체 조회수
              </button>
              <button 
                className={`nav-btn ${chartCategory === 'shorts' ? 'active' : ''}`}
                onClick={() => setChartCategory('shorts')}
              >
                숏비디오
              </button>
            </div>
          </div>
        </div>
        <div className="chart-error">
          <p>{currentError}</p>
        </div>
      </div>
    );
  }

  // 데이터가 없을 때 처리
  if (currentData.length === 0) {
    return (
      <div className="channel-views-chart">
        <div className="chart-header">
          <div className="chart-title-section">
            <h3 className="chart-title">
              {chartCategory === 'total-views' ? '채널 별 조회수 비교차트' : '채널 별 숏비디오 비교차트'}
            </h3>
            <div className="chart-navigation">
              <button 
                className={`nav-btn ${chartCategory === 'total-views' ? 'active' : ''}`}
                onClick={() => setChartCategory('total-views')}
              >
                전체 조회수
              </button>
              <button 
                className={`nav-btn ${chartCategory === 'shorts' ? 'active' : ''}`}
                onClick={() => setChartCategory('shorts')}
              >
                숏비디오
              </button>
            </div>
          </div>
        </div>
        <div className="chart-no-data">
          <p>
            {chartCategory === 'shorts' 
              ? '숏비디오 데이터가 없습니다. 숏폼 콘텐츠를 업로드해보세요.' 
              : '조회수 데이터가 없습니다.'
            }
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="channel-views-chart">
      <div className="chart-header">
        <div className="chart-title-section">
          <h3 className="chart-title">
            {chartCategory === 'total-views' ? '채널 별 조회수 비교차트' : '채널 별 숏비디오 비교차트'}
          </h3>
          <div className="chart-navigation">
            <button 
              className={`nav-btn ${chartCategory === 'total-views' ? 'active' : ''}`}
              onClick={() => setChartCategory('total-views')}
            >
              전체 조회수
            </button>
            <button 
              className={`nav-btn ${chartCategory === 'shorts' ? 'active' : ''}`}
              onClick={() => setChartCategory('shorts')}
            >
              숏비디오
            </button>
          </div>
        </div>
        <div className="chart-type-buttons">
          <button 
            className={`chart-type-btn ${chartType === 'line' ? 'active' : ''}`}
            onClick={() => setChartType('line')}
          >
            라인
          </button>
          <button 
            className={`chart-type-btn ${chartType === 'bar' ? 'active' : ''}`}
            onClick={() => setChartType('bar')}
          >
            막대
          </button>
          <button 
            className={`chart-type-btn ${chartType === 'area' ? 'active' : ''}`}
            onClick={() => setChartType('area')}
          >
            영역
          </button>
        </div>
      </div>
      
      <div className="chart-container">
        <div className="chart-area">
          <div className="y-axis">
            <div className="y-label">조회수</div>
          </div>
          
          <div className="chart-content">
            <svg width="100%" height="300" viewBox="0 0 600 300" className="chart-svg">
              {/* 그리드 라인 */}
              {[0, 1, 2, 3, 4].map(i => (
                <line
                  key={i}
                  x1="40"
                  y1={40 + i * 50}
                  x2="560"
                  y2={40 + i * 50}
                  stroke="#f0f0f0"
                  strokeWidth="1"
                />
              ))}
              
              {/* 차트 타입에 따른 렌더링 */}
              {chartType === 'bar' && renderBarChart()}
              {chartType === 'area' && renderAreaChart()}
              
              {/* 라인 차트 (기본) */}
              {chartType === 'line' && (
                <>
                  {/* 인스타그램 라인 */}
                  {currentData.length > 0 && platformData.instagram && (
                    <polyline
                      points={currentData.map((d, i) => 
                        `${40 + (i / (currentData.length - 1)) * 520},${260 - (d.instagram / maxValue) * 220}`
                      ).join(' ')}
                      fill="none"
                      stroke="#C13584"
                      strokeWidth="3"
                    />
                  )}
                  
                  {/* 인스타그램 데이터 포인트 */}
                  {platformData.instagram && currentData.map((d, i) => (
                    <circle
                      key={`instagram-${i}`}
                      cx={40 + (i / (currentData.length - 1)) * 520}
                      cy={260 - (d.instagram / maxValue) * 220}
                      r="4"
                      fill="#C13584"
                      stroke="#fff"
                      strokeWidth="2"
                    />
                  ))}
                  
                  {/* 유튜브 라인 */}
                  {currentData.length > 0 && platformData.youtube && (
                    <polyline
                      points={currentData.map((d, i) => 
                        `${40 + (i / (currentData.length - 1)) * 520},${260 - (d.youtube / maxValue) * 220}`
                      ).join(' ')}
                      fill="none"
                      stroke="#FF2E31"
                      strokeWidth="3"
                    />
                  )}
                  
                  {/* 유튜브 데이터 포인트 */}
                  {platformData.youtube && currentData.map((d, i) => (
                    <circle
                      key={`youtube-${i}`}
                      cx={40 + (i / (currentData.length - 1)) * 520}
                      cy={260 - (d.youtube / maxValue) * 220}
                      r="4"
                      fill="#FF2E31"
                      stroke="#fff"
                      strokeWidth="2"
                    />
                  ))}
                  
                  {/* 블로그 라인 */}
                  {currentData.length > 0 && platformData.blog && (
                    <polyline
                      points={currentData.map((d, i) => 
                        `${40 + (i / (currentData.length - 1)) * 520},${260 - (d.blog / maxValue) * 220}`
                      ).join(' ')}
                      fill="none"
                      stroke="#03C75A"
                      strokeWidth="3"
                    />
                  )}
                  
                  {/* 블로그 데이터 포인트 */}
                  {platformData.blog && currentData.map((d, i) => (
                    <circle
                      key={`blog-${i}`}
                      cx={40 + (i / (currentData.length - 1)) * 520}
                      cy={260 - (d.blog / maxValue) * 220}
                      r="4"
                      fill="#03C75A"
                      stroke="#fff"
                      strokeWidth="2"
                    />
                  ))}
                </>
              )}
              
              {/* Y축 값 표시 */}
              {[0, 1, 2, 3, 4].map(i => {
                const value = Math.round(maxValue * (1 - i / 4));
                return (
                  <text
                    key={`y-value-${i}`}
                    x="35"
                    y={40 + i * 50 + 5}
                    textAnchor="end"
                    fontSize="8"
                    fill="#999"
                  >
                    {value.toLocaleString()}
                  </text>
                );
              })}
              
              {/* 월 표시 - 모든 월 표시 (플랫폼별 대시보드와 동일) */}
              {currentData.map((d, i) => (
                <text
                  key={`month-${i}`}
                  x={40 + (i / (currentData.length - 1)) * 520}
                  y="290"
                  textAnchor="middle"
                  fontSize="10"
                  fill="#666"
                >
                  {d.month}
                </text>
              ))}
            </svg>
          </div>
        </div>
        
        <div className="chart-legend">
          {platformData.instagram && (
            <div className="legend-item">
              <div className="legend-color" style={{ backgroundColor: '#C13584' }}></div>
              <span>인스타그램</span>
            </div>
          )}
          {platformData.youtube && (
            <div className="legend-item">
              <div className="legend-color" style={{ backgroundColor: '#FF2E31' }}></div>
              <span>유튜브</span>
            </div>
          )}
          {platformData.blog && (
            <div className="legend-item">
              <div className="legend-color" style={{ backgroundColor: '#03C75A' }}></div>
              <span>블로그</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChannelViewsChart;
