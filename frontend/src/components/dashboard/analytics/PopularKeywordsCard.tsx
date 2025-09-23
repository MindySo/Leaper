import React from 'react';
import { useTrendKeywords } from '../../../hooks/trend';
import '../../../styles/dashboard/PopularKeywordsCard.css';

const PopularKeywordsCard: React.FC = () => {
  const { keywords, isLoading, error } = useTrendKeywords();

  // 로딩 상태 처리
  if (isLoading) {
    return (
      <div className="popular-keywords-card">
        <div className="card-header">
          <h3 className="card-title">인기 트렌드 키워드</h3>
          <p className="card-subtitle">실시간 업데이트</p>
        </div>
        <div className="loading">트렌드 키워드를 불러오는 중...</div>
      </div>
    );
  }

  // 에러 상태 처리
  if (error) {
    return (
      <div className="popular-keywords-card">
        <div className="card-header">
          <h3 className="card-title">인기 트렌드 키워드</h3>
          <p className="card-subtitle">실시간 업데이트</p>
        </div>
        <div className="error">{error}</div>
      </div>
    );
  }

  // 키워드가 없는 경우
  if (!keywords || keywords.length === 0) {
    return (
      <div className="popular-keywords-card">
        <div className="card-header">
          <h3 className="card-title">인기 트렌드 키워드</h3>
          <p className="card-subtitle">실시간 업데이트</p>
        </div>
        <div className="no-keywords">트렌드 키워드가 없습니다</div>
      </div>
    );
  }

  return (
    <div className="popular-keywords-card">
      <div className="card-header">
        <h3 className="card-title">인기 트렌드 키워드</h3>
        <p className="card-subtitle">실시간 업데이트</p>
      </div>
      
      <div className="keywords-content">
        {keywords.slice(0, 10).map((keyword, index) => (
          <div key={index} className="keyword-item">
            <div className="keyword-rank">#{index + 1}</div>
            <div className="keyword-info">
              <div className="keyword-title">{keyword}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PopularKeywordsCard;
