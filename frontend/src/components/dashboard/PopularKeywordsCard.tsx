import React from 'react';
import '../../styles/dashboard/PopularKeywordsCard.css';

interface KeywordData {
  id: number;
  title: string;
  views: number;
  engagement: number;
}

const PopularKeywordsCard: React.FC = () => {
  const keywordData: KeywordData[] = [
    { id: 1, title: '왕의왕의 유튜브 쏙쏙 강의', views: 125000, engagement: 8.5 },
    { id: 2, title: '왕의왕의 유튜브 쏙쏙 강의', views: 98000, engagement: 7.2 },
    { id: 3, title: '왕의왕의 유튜브 쏙쏙 강의', views: 87000, engagement: 6.8 },
    { id: 4, title: '왕의왕의 유튜브 쏙쏙 강의', views: 76000, engagement: 6.1 },
  ];

  return (
    <div className="popular-keywords-card">
      <div className="card-header">
        <h3 className="card-title">인기 제목 키워드 TOP 3</h3>
        <p className="card-subtitle">2025.09.04 15:00 기준</p>
        <button className="next-button">→</button>
      </div>
      
      <div className="keywords-list">
        {keywordData.map((keyword, index) => (
          <div key={keyword.id} className="keyword-item">
            <div className="keyword-rank">#{index + 1}</div>
            <div className="keyword-content">
              <div className="keyword-title">{keyword.title}</div>
              <div className="keyword-stats">
                <span className="views">{keyword.views.toLocaleString()}회</span>
                <span className="engagement">{keyword.engagement}%</span>
              </div>
            </div>
            <div className="dropdown-icon">▼</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PopularKeywordsCard;
