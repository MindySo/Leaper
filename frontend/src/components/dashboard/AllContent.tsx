import React from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { useChannelBasicData } from '../../hooks/useChannelBasicData';
import { useContentModal } from '../../hooks/content';
import ContentCard from './ContentCard';
import ContentModal from '../content/ContentModal';
import type { Post } from '../../types/dashboard';
import '../../styles/dashboard/AllContent.css';

interface AllContentProps {
  platformType: 'INSTAGRAM' | 'YOUTUBE' | 'NAVER';
}

const AllContent: React.FC<AllContentProps> = ({ platformType }) => {
  const { platformAccounts } = useUserInfo();
  const { getPostsByPlatform, isLoading, error } = useChannelBasicData(platformAccounts);
  const posts = getPostsByPlatform(platformType);
  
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
              onCardClick={handleCardClick}
            />
          ))
        ) : (
          <div className="all-content-empty">
            <p>게시된 컨텐츠가 없습니다.</p>
          </div>
        )}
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

export default AllContent;