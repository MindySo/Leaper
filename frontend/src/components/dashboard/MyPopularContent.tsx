import React from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { useChannelPopularData } from '../../hooks/useChannelPopularData';
import ContentCard from './ContentCard';
import '../../styles/dashboard/AllContent.css';

interface MyPopularContentProps {
  platformType?: 'INSTAGRAM' | 'YOUTUBE' | 'NAVER';
}

const MyPopularContent: React.FC<MyPopularContentProps> = ({ platformType = 'INSTAGRAM' }) => {
  const { platformAccounts } = useUserInfo();
  const { getPopularContentByPlatform, isLoading } = useChannelPopularData(platformAccounts, platformType);
  const allPopularContents = getPopularContentByPlatform(platformType);
  const popularContents = allPopularContents.slice(0, 4); // 최대 4개만 표시

  if (isLoading) {
    return (
      <div className="all-content">
        <h2 className="all-content-title">나의 인기 콘텐츠</h2>
        <div className="all-content-loading">
          <p>컨텐츠를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="all-content">
      <h2 className="all-content-title">나의 인기 콘텐츠</h2>
      <div className="all-content-grid my-popular-grid">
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
          <div className="all-content-empty">
            <p>인기 콘텐츠가 없습니다.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MyPopularContent;