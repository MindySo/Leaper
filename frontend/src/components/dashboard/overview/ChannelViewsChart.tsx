import React from 'react';
import '../../../styles/dashboard/ChannelViewsChart.css';

interface ChartData {
  month: string;
  instagram: number;
  youtube: number;
  blog: number;
}

const ChannelViewsChart: React.FC = () => {
  const chartData: ChartData[] = [
    { month: '01', instagram: 1200, youtube: 800, blog: 400 },
    { month: '02', instagram: 1400, youtube: 900, blog: 500 },
    { month: '03', instagram: 1600, youtube: 1000, blog: 600 },
    { month: '04', instagram: 1800, youtube: 1100, blog: 700 },
    { month: '05', instagram: 2000, youtube: 1200, blog: 800 },
    { month: '06', instagram: 2200, youtube: 1300, blog: 900 },
    { month: '07', instagram: 2400, youtube: 1400, blog: 1000 },
    { month: '08', instagram: 2600, youtube: 1500, blog: 1100 },
    { month: '09', instagram: 2800, youtube: 1600, blog: 1200 },
    { month: '10', instagram: 3000, youtube: 1700, blog: 1300 },
    { month: '11', instagram: 3200, youtube: 1800, blog: 1400 },
    { month: '12', instagram: 3400, youtube: 1900, blog: 1500 },
  ];

  const maxValue = Math.max(...chartData.map(d => Math.max(d.instagram, d.youtube, d.blog)));

  return (
    <div className="channel-views-chart">
      <div className="chart-header">
        <h3 className="chart-title">채널 별 조회수 비교차트</h3>
        <button className="next-button">→</button>
      </div>
      
      <div className="chart-container">
        <div className="chart-area">
          <div className="y-axis">
            <div className="y-label">조회수</div>
          </div>
          
          <div className="chart-content">
            <svg width="100%" height="120" viewBox="0 0 400 200">
              {/* 그리드 라인 */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => (
                <line
                  key={index}
                  x1="20"
                  y1={20 + (160 * ratio)}
                  x2="380"
                  y2={20 + (160 * ratio)}
                  stroke="#e9ecef"
                  strokeWidth="1"
                  strokeDasharray="2,2"
                />
              ))}
              
              {/* 인스타그램 라인 */}
              <polyline
                points={chartData.map((d, i) => 
                  `${20 + (i / (chartData.length - 1)) * 360},${180 - (d.instagram / maxValue) * 160}`
                ).join(' ')}
                fill="none"
                stroke="#FF6B9D"
                strokeWidth="2"
              />
              
              {/* 인스타그램 데이터 포인트 */}
              {chartData.map((d, i) => (
                <circle
                  key={`instagram-${i}`}
                  cx={20 + (i / (chartData.length - 1)) * 360}
                  cy={180 - (d.instagram / maxValue) * 160}
                  r="3"
                  fill="#FF6B9D"
                />
              ))}
              
              {/* 유튜브 라인 */}
              <polyline
                points={chartData.map((d, i) => 
                  `${20 + (i / (chartData.length - 1)) * 360},${180 - (d.youtube / maxValue) * 160}`
                ).join(' ')}
                fill="none"
                stroke="#FF8C42"
                strokeWidth="2"
              />
              
              {/* 유튜브 데이터 포인트 */}
              {chartData.map((d, i) => (
                <circle
                  key={`youtube-${i}`}
                  cx={20 + (i / (chartData.length - 1)) * 360}
                  cy={180 - (d.youtube / maxValue) * 160}
                  r="3"
                  fill="#FF8C42"
                />
              ))}
              
              {/* 블로그 라인 */}
              <polyline
                points={chartData.map((d, i) => 
                  `${20 + (i / (chartData.length - 1)) * 360},${180 - (d.blog / maxValue) * 160}`
                ).join(' ')}
                fill="none"
                stroke="#4ECDC4"
                strokeWidth="2"
              />
              
              {/* 블로그 데이터 포인트 */}
              {chartData.map((d, i) => (
                <circle
                  key={`blog-${i}`}
                  cx={20 + (i / (chartData.length - 1)) * 360}
                  cy={180 - (d.blog / maxValue) * 160}
                  r="3"
                  fill="#4ECDC4"
                />
              ))}
            </svg>
            
            <div className="x-axis">
              {chartData.map((d, i) => (
                <div key={i} className="x-tick">
                  {d.month}
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="chart-legend">
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#FF6B9D' }}></div>
            <span>인스타</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#FF8C42' }}></div>
            <span>유튜브</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#4ECDC4' }}></div>
            <span>블로그</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChannelViewsChart;
