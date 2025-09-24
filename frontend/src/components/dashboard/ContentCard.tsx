import React from 'react';
import type { Post } from '../../types/dashboard';
import '../../styles/dashboard/AllContent.css';

interface ContentCardProps {
  contentId: number;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  durationSeconds?: number;
  viewCount?: number;
  likeCount?: number;
  publishedAt: string;
  contentType?: string;
  onCardClick?: (post: Post) => void;
}

const ContentCard: React.FC<ContentCardProps> = ({
  contentId,
  title,
  description,
  thumbnailUrl,
  durationSeconds,
  viewCount,
  likeCount,
  publishedAt,
  contentType,
  onCardClick
}) => {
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
    }).replace(/\./g, '/').replace(/\s/g, '');
  };

  const getContentTypeInfo = (type: string) => {
    const typeMap: Record<string, { label: string; color: string }> = {
      'SHORTS': { label: '숏츠', color: '#FF6B9D' },
      'REEL': { label: '릴스', color: '#4ECDC4' },
      'POST': { label: '포스트', color: '#45B7D1' },
      'STORY': { label: '스토리', color: '#96CEB4' },
      'VIDEO': { label: '영상', color: '#FFEAA7' }
    };
    return typeMap[type] || { label: type, color: '#6C757D' };
  };

  const contentTypeInfo = contentType ? getContentTypeInfo(contentType) : null;

  // 카드 클릭 핸들러
  const handleCardClick = () => {
    if (onCardClick) {
      const post: Post = {
        contentId,
        contentType: contentType as any,
        title,
        description: description || '',
        thumbnailUrl: thumbnailUrl || '',
        contentUrl: '', // ContentCard에서는 contentUrl이 없으므로 빈 문자열
        durationSeconds: durationSeconds || 0,
        publishedAt,
        tags: [], // ContentCard에서는 tags 정보가 없으므로 빈 배열
      };
      onCardClick(post);
    }
  };

  return (
    <div 
      className="all-content-item" 
      onClick={handleCardClick}
      style={{ cursor: onCardClick ? 'pointer' : 'default' }}
    >
      <div className="all-content-image">
        <img 
          src={thumbnailUrl || "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=200&fit=crop"} 
          alt={title}
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=200&fit=crop";
          }}
        />
        {durationSeconds && durationSeconds > 0 && (
          <span className="all-content-duration">
            {formatDuration(durationSeconds)}
          </span>
        )}
        {contentTypeInfo && (
          <span 
            className="all-content-type-badge"
            style={{ backgroundColor: contentTypeInfo.color }}
          >
            {contentTypeInfo.label}
          </span>
        )}
      </div>
      <div className="all-content-info">
        <span className="all-content-date">
          {formatDate(publishedAt)}
        </span>
        <h3 className="all-content-video-title">{title}</h3>
        <p className="all-content-desc">
          {description || '설명이 없습니다.'}
        </p>
        {(viewCount || likeCount) && (
          <div className="all-content-stats">
            {viewCount && <span>조회수 {viewCount.toLocaleString()}</span>}
            {likeCount && <span>좋아요 {likeCount.toLocaleString()}</span>}
          </div>
        )}
      </div>
    </div>
  );
};

export default ContentCard;