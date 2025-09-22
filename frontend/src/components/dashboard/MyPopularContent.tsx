import React from 'react';
import '../../styles/dashboard/MyPopularContent.css';

const MyPopularContent: React.FC = () => {
  return (
    <div className="my-popular-content">
      <h2 className="section-title">나의 인기 콘텐츠</h2>
      <div className="content-grid">
        <div className="content-item">
          <div className="content-image">
            <img src="https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=200&fit=crop" alt="무한성 진입" />
            <span className="content-duration">1:54</span>
          </div>
          <div className="content-info">
            <span className="content-date">2025/08/16</span>
            <h3 className="content-title">무한성 진입</h3>
            <p className="content-desc">해답 영상은 귀멸의 칼날 무한성 진입 알 때 ost를 각색한 것으로</p>
            <div className="content-stats">
              <span>조회수 300000</span>
              <span>좋아요 2000</span>
              <span>댓글 300</span>
            </div>
          </div>
        </div>

        <div className="content-item">
          <div className="content-image">
            <img src="https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=200&fit=crop" alt="무한성 진입" />
            <span className="content-duration">1:54</span>
          </div>
          <div className="content-info">
            <span className="content-date">2025/08/16</span>
            <h3 className="content-title">무한성 진입</h3>
            <p className="content-desc">해답 영상은 귀멸의 칼날 무한성 진입 알 때 ost를 각색한 것으로</p>
            <div className="content-stats">
              <span>조회수 300000</span>
              <span>좋아요 2000</span>
              <span>댓글 300</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyPopularContent;