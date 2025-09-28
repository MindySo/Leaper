import React, { useMemo } from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { useChannelPopularData } from '../../hooks/useChannelPopularData';
import { useContentModal } from '../../hooks/content';
import ContentCard from './ContentCard';
import ContentModal from '../content/ContentModal';
import InstagramTrends from './InstagramTrends';
import YouTubeTrends from './YouTubeTrends';
import type { Post } from '../../types/dashboard';
import '../../styles/dashboard/PopularContentWithTrends.css';

interface PopularContentWithTrendsProps {
  platformType?: 'INSTAGRAM' | 'YOUTUBE' | 'NAVER';
}

const PopularContentWithTrends: React.FC<PopularContentWithTrendsProps> = ({ 
  platformType = 'INSTAGRAM' 
}) => {
  const { platformAccounts } = useUserInfo();
  const { getPopularContentByPlatform, isLoading } = useChannelPopularData(platformAccounts, platformType);
  const allPopularContents = getPopularContentByPlatform(platformType);
  const popularContents = allPopularContents.slice(0, 2); // 최대 2개만 표시
  
  // 컨텐츠 모달 훅
  const {
    isOpen,
    data: modalData,
    isLoading: modalLoading,
    error: modalError,
    closeModal,
    fetchContentDetail,
  } = useContentModal();

  // 카드 클릭 핸들러
  const handleCardClick = (post: Post) => {
    fetchContentDetail(post.contentId);
  };

  // 플랫폼별 트렌드 컴포넌트 선택
  const trendsComponent = useMemo(() => {
    switch (platformType) {
      case 'YOUTUBE':
        return <YouTubeTrends />;
      case 'INSTAGRAM':
      default:
        return <InstagramTrends />;
    }
  }, [platformType]);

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
              onCardClick={handleCardClick}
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
          {trendsComponent}
        </div>
      </div>
      
      {/* 컨텐츠 모달 */}
      <ContentModal
        isOpen={isOpen}
        data={modalData}
        isLoading={modalLoading}
        error={modalError}
        onClose={closeModal}
      />
    </div>
  );
};

export default PopularContentWithTrends;
