import React from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { useChannelData } from '../../hooks/useChannelData';
import ContentCard from './ContentCard';
import InstagramTrends from './InstagramTrends';
import YouTubeTrends from './YouTubeTrends';
import '../../styles/dashboard/PopularContentWithTrends.css';

interface PopularContentWithTrendsProps {
  platformType?: 'INSTAGRAM' | 'YOUTUBE' | 'NAVER';
}

const PopularContentWithTrends: React.FC<PopularContentWithTrendsProps> = ({ 
  platformType = 'INSTAGRAM' 
}) => {
  const { platformAccounts } = useUserInfo();
  const { getPopularContentByPlatform, isLoading } = useChannelData(platformAccounts);
  const allPopularContents = getPopularContentByPlatform(platformType);
  const popularContents = allPopularContents.slice(0, 2); // 최대 2개만 표시

  // 플랫폼별 트렌드 컴포넌트 선택
  const renderTrends = () => {
    switch (platformType) {
      case 'YOUTUBE':
        return <YouTubeTrends />;
      case 'INSTAGRAM':
      default:
        return <InstagramTrends />;
    }
  };

  if (isLoading) {
    return (
      <div className="popular-content-with-trends">
        <h2 className="section-title">나의 인기 콘텐츠 & 트렌드</h2>
        <div className="content-loading">
          <p>컨텐츠를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="popular-content-with-trends">
      <h2 className="section-title">나의 인기 콘텐츠 & 트렌드</h2>
      <div className="content-trends-grid">
        {/* 인기 컨텐츠 2개 - 항상 2칸 차지 */}
        {popularContents.length > 0 ? (
          popularContents.map((content) => (
            <ContentCard
              key={content.contentId}
              contentId={content.contentId}
              title={content.title}
              thumbnailUrl={content.thumbnailUrl}
              durationSeconds={content.durationSeconds}
              viewCount={content.viewCount}
              likeCount={content.likeCount}
              publishedAt={content.publishedAt}
            />
          ))
        ) : (
          <>
            <div className="content-empty">
              <p>인기 콘텐츠가 없습니다.</p>
            </div>
            <div className="content-empty">
              <p>인기 콘텐츠가 없습니다.</p>
            </div>
          </>
        )}
        
        {/* 트렌드 2개 - 플랫폼별로 동적 렌더링 */}
        <div className="trends-slot">
          {renderTrends()}
        </div>
      </div>
    </div>
  );
};

export default PopularContentWithTrends;
