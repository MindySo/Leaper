import React, { useEffect, useState } from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { getChannelPosts } from '../../api/channel';
import type { Post } from '../../types';
import '../../styles/dashboard/AllContent.css';

const AllContent: React.FC = () => {
  const { platformAccounts } = useUserInfo();
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 인스타그램 계정 찾기
  const instagramAccount = platformAccounts.find(
    account => account.platformTypeId === 'INSTAGRAM'
  );

  useEffect(() => {
    const fetchPosts = async () => {
      if (!instagramAccount?.platformAccountId) {
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        const response = await getChannelPosts(instagramAccount.platformAccountId, 8);
        setPosts(response.data.contents);
      } catch (err) {
        console.error('게시물 조회 실패:', err);
        setError('게시물을 불러오는데 실패했습니다.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPosts();
  }, [instagramAccount?.platformAccountId]);
  // 시간 포맷팅 함수
  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // 날짜 포맷팅 함수
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).replace(/\./g, '/').replace(/\s/g, '');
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

  if (!instagramAccount) {
    return (
      <div className="all-content">
        <h2 className="all-content-title">모든 컨텐츠</h2>
        <div className="all-content-error">
          <p>인스타그램 계정이 연결되지 않았습니다.</p>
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
            <div key={post.contentId} className="all-content-item">
              <div className="all-content-image">
                <img 
                  src={post.thumbnailUrl || "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=200&fit=crop"} 
                  alt={post.title}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=300&h=200&fit=crop";
                  }}
                />
                {post.durationSeconds > 0 && (
                  <span className="all-content-duration">
                    {formatDuration(post.durationSeconds)}
                  </span>
                )}
              </div>
              <div className="all-content-info">
                <span className="all-content-date">
                  {formatDate(post.publishedAt)}
                </span>
                <h3 className="all-content-video-title">{post.title}</h3>
                <p className="all-content-desc">
                  {post.description || '설명이 없습니다.'}
                </p>
              </div>
            </div>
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