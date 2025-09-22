import React from 'react';
import '../../styles/dashboard/InstagramTrends.css';

const InstagramTrends: React.FC = () => {
  return (
    <div className="instagram-trends">
      <h2 className="section-title">인스타그램 트렌드</h2>
      <div className="trends-content">
        <div className="trends-grid">
          <div className="trend-category">
            <div className="trend-header">
              <span className="trend-icon">👑</span>
              <span className="trend-title">인기있는 콘텐츠</span>
            </div>
            <div className="trend-items">
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">무한성 커버영상입니다</span>
              </div>
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">무한성 커버영상입니다</span>
              </div>
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">무한성 커버영상입니다</span>
              </div>
            </div>
          </div>

          <div className="trend-category">
            <div className="trend-header">
              <span className="trend-icon">👑</span>
              <span className="trend-title">인기있는 인플루언서</span>
            </div>
            <div className="trend-items">
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">151212명</span>
              </div>
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">151212명</span>
              </div>
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">151212명</span>
              </div>
            </div>
          </div>

          <div className="trend-category">
            <div className="trend-header">
              <span className="trend-icon">🔥</span>
              <span className="trend-title">요즘 뜨는 콘텐츠</span>
            </div>
            <div className="trend-items">
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">무한성 커버영상입니다</span>
              </div>
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">무한성 커버영상입니다</span>
              </div>
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">무한성 커버영상입니다</span>
              </div>
            </div>
          </div>

          <div className="trend-category">
            <div className="trend-header">
              <span className="trend-icon">🔥</span>
              <span className="trend-title">요즘 뜨는 인플루언서</span>
            </div>
            <div className="trend-items">
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">151212명</span>
              </div>
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">151212명</span>
              </div>
              <div className="trend-item">
                <span className="trend-keyword">커버링</span>
                <span className="trend-desc">151212명</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InstagramTrends;