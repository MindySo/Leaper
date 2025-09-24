import React from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { useChannelData } from '../../hooks/useChannelData';
import '../../styles/dashboard/MyPopularContent.css';

interface MyPopularContentProps {
  platformType?: 'INSTAGRAM' | 'YOUTUBE' | 'NAVER';
}

const MyPopularContent: React.FC<MyPopularContentProps> = ({ platformType = 'INSTAGRAM' }) => {
  const { platformAccounts } = useUserInfo();
  const { getPopularContentByPlatform, isLoading } = useChannelData(platformAccounts);
  const popularContents = getPopularContentByPlatform(platformType);

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };
  if (isLoading) {
    return (
      <div className="my-popular-content">
        <h2 className="section-title">나의 인기 콘텐츠</h2>
        <div className="content-grid">
          <div>로딩 중...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="my-popular-content">
      <h2 className="section-title">나의 인기 콘텐츠</h2>
      <div className="content-grid">
        {popularContents.length > 0 ? (
          popularContents.map((content) => (
            <div key={content.contentId} className="content-item">
              <div className="content-image">
                <img
                  src={content.thumbnailUrl || "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=200&fit=crop"}
                  alt={content.title}
                />
                <span className="content-duration">{formatDuration(content.durationSeconds)}</span>
              </div>
              <div className="content-info">
                <span className="content-date">
                  {new Date(content.publishedAt).toLocaleDateString('ko-KR')}
                </span>
                <h3 className="content-title">{content.title}</h3>
                <div className="content-stats">
                  <span>조회수 {content.viewCount.toLocaleString()}</span>
                  <span>좋아요 {content.likeCount.toLocaleString()}</span>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div>인기 콘텐츠가 없습니다.</div>
        )}
      </div>
    </div>
  );
};

export default MyPopularContent;