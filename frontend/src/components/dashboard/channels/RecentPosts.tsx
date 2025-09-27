import React from 'react';
import type { RecentPostsProps } from '../../../types';
import { useContentModal } from '../../../hooks/content';
import ContentModal from '../../content/ContentModal';
import { getContentTypeInfo } from '../../../utils/contentTypeUtils';
import type { Post } from '../../../types/dashboard';
import '../../../styles/dashboard/RecentPosts.css';

const RecentPosts: React.FC<RecentPostsProps> = ({ platformType: _platformType, posts }) => {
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

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).replace(/\./g, '/').replace(/\s/g, '').replace(/\/$/, '');
  };

  return (
    <div className="recent-posts">
      <div className="recent-posts-grid">
        {posts.length > 0 ? (
          posts.map((post) => {
            const contentTypeInfo = post.contentType ? getContentTypeInfo(post.contentType) : null;
            
            return (
              <div 
                key={post.contentId} 
                className="recent-post-item"
                onClick={() => handleCardClick(post)}
                style={{ cursor: 'pointer' }}
              >
                <div className="recent-post-image">
                  <img 
                    src={post.thumbnailUrl || "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=200&fit=crop"} 
                    alt={post.title}
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=200&fit=crop";
                    }}
                  />
                  {post.durationSeconds && post.durationSeconds > 0 && (
                    <span className="recent-post-duration">
                      {formatDuration(post.durationSeconds)}
                    </span>
                  )}
                  {contentTypeInfo && (
                    <span 
                      className="recent-post-type-badge"
                      style={{ backgroundColor: contentTypeInfo.color }}
                    >
                      {contentTypeInfo.label}
                    </span>
                  )}
                </div>
                <div className="recent-post-info">
                  <span className="recent-post-date">
                    {formatDate(post.publishedAt)}
                  </span>
                  <h3 className="recent-post-title">{post.title}</h3>
                  <p className="recent-post-desc">
                    {post.description || '설명이 없습니다.'}
                  </p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="recent-post-empty">
            <p>게시물이 없습니다</p>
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

export default RecentPosts;
