import React from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { useChannelData } from '../../hooks/useChannelData';
import ContentCard from './ContentCard';
import '../../styles/dashboard/AllContent.css';

interface AllContentProps {
  platformType: 'INSTAGRAM' | 'YOUTUBE' | 'NAVER';
}

const AllContent: React.FC<AllContentProps> = ({ platformType }) => {
  const { platformAccounts } = useUserInfo();
  const { getPostsByPlatform, isLoading, error } = useChannelData(platformAccounts);
  const posts = getPostsByPlatform(platformType);

  if (isLoading) {
    return (
      <div className="all-content">
        <h2 className="all-content-title">모든 컨텐츠</h2>
        <div className="all-content-loading">
          <p>컨텐츠를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="all-content">
        <h2 className="all-content-title">모든 컨텐츠</h2>
        <div className="all-content-error">
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (posts.length === 0 && !isLoading) {
    return (
      <div className="all-content">
        <h2 className="all-content-title">모든 컨텐츠</h2>
        <div className="all-content-error">
          <p>{platformType} 계정이 연결되지 않았거나 게시물이 없습니다.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="all-content">
      <h2 className="all-content-title">모든 컨텐츠</h2>
      <div className="all-content-grid">
        {posts.length > 0 ? (
          posts.map((post) => (
            <ContentCard
              key={post.contentId}
              contentId={post.contentId}
              title={post.title}
              description={post.description}
              thumbnailUrl={post.thumbnailUrl}
              durationSeconds={post.durationSeconds}
              publishedAt={post.publishedAt}
              contentType={post.contentType}
            />
          ))
        ) : (
          <div className="all-content-empty">
            <p>게시된 컨텐츠가 없습니다.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllContent;