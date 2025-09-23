import React, { useState, useEffect } from 'react';
import { getDailyMyPopularContent } from '../../api/channel/channel';
import '../../styles/dashboard/MyPopularContent.css';

interface PopularContent {
  contentId: number;
  title: string;
  thumbnailUrl: string;
  viewCount: number;
  likeCount: number;
  durationSeconds: number;
  publishedAt: string;
  snapshotDate: string;
}

const MyPopularContent: React.FC = () => {
  const [popularContents, setPopularContents] = useState<PopularContent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPopularContent = async () => {
      try {
        const platformAccounts = JSON.parse(localStorage.getItem('platformAccounts') || '[]');
        const instagramAccount = platformAccounts.find((account: any) => account.platformTypeId === 'INSTAGRAM');

        if (instagramAccount) {
          const response = await getDailyMyPopularContent(instagramAccount.platformAccountId);
          setPopularContents(response.data.popularContents || []);
        }
      } catch (error) {
        console.error('인기 콘텐츠 조회 오류:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPopularContent();
  }, []);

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
          popularContents.map((content, index) => (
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