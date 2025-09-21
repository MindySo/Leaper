import React from 'react';
import '../../styles/dashboard/InstagramDashboard.css';

const InstagramDashboard: React.FC = () => {
  return (
    <div className="insta-dash-container">
      <div className="insta-dash-layout">
        {/* 왼쪽: 4개 카드 2x2 그리드 */}
        <div className="insta-dash-left">
          {/* 프로필 카드 */}
          <div className="insta-card insta-profile-card">
            <div className="insta-profile-left">
              <img
                src="https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face"
                alt="Profile"
                className="insta-profile-img"
              />
            </div>
            <div className="insta-profile-right">
              <h2 className="insta-profile-name">WWS_min</h2>
              <p className="insta-profile-category">IT 크리에이터</p>
              <div className="insta-stats">
                <div className="insta-stat">
                  <span className="insta-stat-label">팔로워</span>
                  <span className="insta-stat-value">323</span>
                </div>
                <div className="insta-stat">
                  <span className="insta-stat-label">팔로워</span>
                  <span className="insta-stat-value">323</span>
                </div>
                <div className="insta-stat">
                  <span className="insta-stat-label">팔로워</span>
                  <span className="insta-stat-value">323</span>
                </div>
              </div>
            </div>
          </div>

          {/* 호감도 수준 카드 */}
          <div className="insta-card insta-favorability-card">
            <h3 className="insta-card-title">호감도 수준</h3>
            <div className="insta-score-section">
              <div className="insta-score-display">
                <span className="insta-score-number">95</span>
                <span className="insta-score-unit">점</span>
              </div>
              <div className="insta-score-bar">
                <div className="insta-score-fill" style={{ height: '95%' }}></div>
              </div>
            </div>
            <p className="insta-score-desc">내 게시물 대비 호감도가 높지 않은 편</p>
          </div>

          {/* 컨텐츠 유형 분석 카드 */}
          <div className="insta-card insta-content-card">
            <h3 className="insta-card-title">컨텐츠 유형 분석</h3>
            <div className="insta-chart-container">
              <div className="insta-donut-chart">
                <svg viewBox="0 0 100 100" className="insta-pie-chart">
                  <circle
                    cx="50"
                    cy="50"
                    r="30"
                    fill="none"
                    stroke="#8B5FBF"
                    strokeWidth="20"
                    strokeDasharray="84.78 251.33"
                    strokeDashoffset="25"
                    transform="rotate(-90 50 50)"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="30"
                    fill="none"
                    stroke="#A78BFA"
                    strokeWidth="20"
                    strokeDasharray="60.31 251.33"
                    strokeDashoffset="-59.78"
                    transform="rotate(-90 50 50)"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="30"
                    fill="none"
                    stroke="#C4B5FD"
                    strokeWidth="20"
                    strokeDasharray="43.35 251.33"
                    strokeDashoffset="-120.09"
                    transform="rotate(-90 50 50)"
                  />
                </svg>
              </div>
              <div className="insta-chart-legend">
                <div className="insta-legend-item">
                  <span className="insta-legend-dot" style={{ backgroundColor: '#8B5FBF' }}></span>
                  <span className="insta-legend-text">콘텐츠</span>
                  <span className="insta-legend-percent">45%</span>
                </div>
                <div className="insta-legend-item">
                  <span className="insta-legend-dot" style={{ backgroundColor: '#A78BFA' }}></span>
                  <span className="insta-legend-text">일상</span>
                  <span className="insta-legend-percent">32%</span>
                </div>
                <div className="insta-legend-item">
                  <span className="insta-legend-dot" style={{ backgroundColor: '#C4B5FD' }}></span>
                  <span className="insta-legend-text">기타</span>
                  <span className="insta-legend-percent">23%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 오른쪽: 차트 영역 */}
        <div className="insta-dash-right">
          <div className="insta-card insta-chart-card">
            <h3 className="insta-card-title">인스타그램 조회수 차트</h3>
            <div className="insta-line-chart">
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

                {/* 차트 라인들 */}
                <polyline
                  fill="none"
                  stroke="#E91E63"
                  strokeWidth="2"
                  points="40,160 70,150 100,140 130,130 160,120 190,110 220,100 250,90 280,80 310,70 340,60 360,50"
                />
                <polyline
                  fill="none"
                  stroke="#FF9800"
                  strokeWidth="2"
                  points="40,170 70,165 100,155 130,145 160,135 190,125 220,115 250,105 280,95 310,85 340,75 360,65"
                />
                <polyline
                  fill="none"
                  stroke="#4CAF50"
                  strokeWidth="2"
                  points="40,180 70,175 100,170 130,165 160,160 190,155 220,150 250,145 280,140 310,135 340,130 360,125"
                />

                {/* X축 라벨 */}
                {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((month, index) => (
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

              <div className="insta-chart-legend">
                <div className="insta-legend-item">
                  <span className="insta-legend-dot" style={{ backgroundColor: '#E91E63' }}></span>
                  <span className="insta-legend-text">인스타</span>
                </div>
                <div className="insta-legend-item">
                  <span className="insta-legend-dot" style={{ backgroundColor: '#FF9800' }}></span>
                  <span className="insta-legend-text">유튜브</span>
                </div>
                <div className="insta-legend-item">
                  <span className="insta-legend-dot" style={{ backgroundColor: '#4CAF50' }}></span>
                  <span className="insta-legend-text">블로그</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstagramDashboard;