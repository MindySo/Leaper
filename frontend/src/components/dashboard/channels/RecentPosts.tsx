import React from 'react';
import type { RecentPostsProps } from '../../../types';
import '../../../styles/dashboard/RecentPosts.css';

const RecentPosts: React.FC<RecentPostsProps> = ({ platformType: _platformType, posts }) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).replace(/\./g, '/').replace(/\s/g, '');
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getOverlayText = (contentType: string) => {
    switch (contentType) {
      case 'VIDEO_SHORT':
        return 'SHORTS';
      case 'VIDEO_LONG':
        return 'VIDEO';
      case 'POST':
        return 'POST';
      case 'BLOG':
        return 'BLOG';
      default:
        return '';
    }
  };

  return (
    <div className="recent-posts">
      <div className="posts-grid">
        {posts.length > 0 ? (
          posts.map((post) => (
            <div key={post.contentId} className="post-card">
              <div className="post-thumbnail">
                <img
                  src={post.thumbnailUrl}
                  alt={post.title}
                  className="thumbnail-image"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div className="overlay-text">{getOverlayText(post.contentType)}</div>
                <div className="duration-badge">{formatDuration(post.durationSeconds)}</div>
              </div>
              <div className="post-content">
                <h4 className="post-title">{post.title}</h4>
                <p className="post-description">{post.description}</p>
                <div className="post-meta">
                  <div className="post-date">{formatDate(post.publishedAt)}</div>
                  {post.tags.length > 0 && (
                    <div className="post-tags">
                      {post.tags.slice(0, 3).map((tag, index) => (
                        <span key={index} className="tag">#{tag}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="no-posts">
            <p>게시물이 없습니다</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecentPosts;
