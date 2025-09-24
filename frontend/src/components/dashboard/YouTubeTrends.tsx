import React from 'react';
import '../../styles/dashboard/YouTubeTrends.css';

const YouTubeTrends: React.FC = () => {
  return (
    <div className="youtube-trends">
      <h3 className="youtube-trends-title">유튜브 트렌드</h3>
      <div className="youtube-trends-content">
        <div className="youtube-trend-item">
          <div className="youtube-trend-icon">📈</div>
          <div className="youtube-trend-info">
            <span className="youtube-trend-keyword">#코딩</span>
            <span className="youtube-trend-count">+15%</span>
          </div>
        </div>
        <div className="youtube-trend-item">
          <div className="youtube-trend-icon">🔥</div>
          <div className="youtube-trend-info">
            <span className="youtube-trend-keyword">#개발</span>
            <span className="youtube-trend-count">+23%</span>
          </div>
        </div>
        <div className="youtube-trend-item">
          <div className="youtube-trend-icon">⚡</div>
          <div className="youtube-trend-info">
            <span className="youtube-trend-keyword">#프로그래밍</span>
            <span className="youtube-trend-count">+8%</span>
          </div>
        </div>
        <div className="youtube-trend-item">
          <div className="youtube-trend-icon">💻</div>
          <div className="youtube-trend-info">
            <span className="youtube-trend-keyword">#웹개발</span>
            <span className="youtube-trend-count">+12%</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default YouTubeTrends;
