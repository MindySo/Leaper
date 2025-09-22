import React from 'react';
import '../../../styles/dashboard/PopularKeywordsCard.css';

const PopularKeywordsCard: React.FC = () => {
  const keywords = [
    { rank: 3, title: '왕의왕의 유튜브 쏙쏙 강의', views: 87000, percentage: 6.8 },
    { rank: 4, title: '왕의왕의 유튜브 쏙쏙 강의', views: 76000, percentage: 6.1 },
  ];

  return (
    <div className="popular-keywords-card">
      <div className="card-header">
        <h3 className="card-title">인기 제목 키워드 TOP 3</h3>
        <p className="card-subtitle">2025.09.04 15:00 기준</p>
      </div>
      
      <div className="keywords-content">
        {keywords.map((keyword) => (
          <div key={keyword.rank} className="keyword-item">
            <div className="keyword-rank">#{keyword.rank}</div>
            <div className="keyword-info">
              <div className="keyword-title">{keyword.title}</div>
              <div className="keyword-stats">
                <span className="views">{keyword.views.toLocaleString()}회</span>
                <span className="percentage">{keyword.percentage}%</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PopularKeywordsCard;
