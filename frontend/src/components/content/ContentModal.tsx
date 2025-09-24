import React, { useEffect } from 'react';
import type { ContentModalData } from '../../types/content';
import ContentCard from '../dashboard/ContentCard';
import '../../styles/content/ContentModal.css';

interface ContentModalProps {
  isOpen: boolean;
  data: ContentModalData | null;
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
}

const ContentModal: React.FC<ContentModalProps> = ({
  isOpen,
  data,
  isLoading,
  error,
  onClose,
}) => {
  // ESC 키로 모달 닫기
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden'; // 스크롤 방지
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // 모달 외부 클릭으로 닫기
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  // 날짜 포맷팅
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).replace(/\./g, '/').replace(/\s/g, '');
  };

  // 지속시간 포맷팅
  const formatDuration = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // 숫자 포맷팅 (천 단위 콤마)
  const formatNumber = (num: number): string => {
    return num.toLocaleString('ko-KR');
  };

  if (!isOpen) return null;

  return (
    <div className="content-modal-overlay" onClick={handleBackdropClick}>
      <div className="content-modal-container">
        {/* 헤더 */}
        <div className="content-modal-header">
          <div className="content-modal-title">
            <h2>컨텐츠 상세 분석</h2>
          </div>
          <button 
            className="content-modal-close-btn"
            onClick={onClose}
            aria-label="모달 닫기"
          >
            ✕
          </button>
        </div>

        {/* 컨텐츠 */}
        <div className="content-modal-body">
          {isLoading && (
            <div className="content-modal-loading">
              <div className="loading-spinner"></div>
              <p>컨텐츠 정보를 불러오는 중...</p>
            </div>
          )}

          {error && (
            <div className="content-modal-error">
              <p>❌ {error}</p>
              <button onClick={onClose} className="error-close-btn">
                닫기
              </button>
            </div>
          )}

          {data && !isLoading && !error && (
            <div className="content-modal-content">
              {/* 상단 섹션 - 썸네일과 기본 정보 */}
              <div className="content-modal-top-section">
                <div className="content-header-info">
                  <span className="content-date">{formatDate(data.publishedAt)}</span>
                </div>
                
                <div className="content-thumbnail-section">
                  <div className="content-thumbnail">
                    <img 
                      src={data.thumbnailUrl} 
                      alt={data.title}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=300&fit=crop";
                      }}
                    />
                    {data.durationSeconds > 0 && (
                      <span className="content-duration">
                        {formatDuration(data.durationSeconds)}
                      </span>
                    )}
                  </div>
                  
                  <div className="content-info">
                    <h3 className="content-title">{data.title}</h3>
                    <p className="content-description">{data.description}</p>
                    <div className="content-stats">
                      <span>조회수 {formatNumber(data.viewCount || 0)}</span>
                      <span>좋아요 {formatNumber(data.likeCount || 0)}</span>
                      <span>댓글 {formatNumber(data.commentCount || 0)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI 분석 섹션 */}
              <div className="content-ai-analysis">
                {/* AI로 분석한 당근과 채찍 - 제목과 당근/채찍이 같은 행 */}
                <div className="carrot-stick-row">
                  {/* 제목 섹션 */}
                  <div className="title-section">
                    <h3 className="ai-analysis-title">AI로 분석한 당근과 채찍</h3>
                    <p className="ai-analysis-subtitle">
                      좋아요수가 많은 댓글들 중 긍정 감정과 부정 감정을 분석해 정리하였습니다.
                    </p>
                  </div>
                  
                  {/* 당근과 채찍 섹션 */}
                  <div className="analysis-sections">
                    {/* 당근 섹션 */}
                    <div className="carrot-section">
                      <div className="carrot-header">
                        <span className="carrot-emoji">🥕</span>
                        <span className="carrot-title">당근!</span>
                      </div>
                      <ul className="carrot-list">
                        {data.aiAnalysis?.carrotFeedback?.map((feedback, index) => (
                          <li key={index}>{index + 1}. {feedback}</li>
                        )) || (
                          <li>인사이트가 준비중입니다...</li>
                        )}
                      </ul>
                    </div>

                    {/* 채찍 섹션 */}
                    <div className="stick-section">
                      <div className="stick-header">
                        <span className="stick-emoji">🪒</span>
                        <span className="stick-title">채찍!</span>
                      </div>
                      <ul className="stick-list">
                        {data.aiAnalysis?.stickFeedback?.map((feedback, index) => (
                          <li key={index}>{index + 1}. {feedback}</li>
                        )) || (
                          <li>인사이트가 준비중입니다...</li>
                        )}
                      </ul>
                    </div>
                  </div>
                </div>

                {/* 댓글 감정 분석 피드백과 호감도 수준 - 같은 선상 */}
                <div className="bottom-analysis-grid">
                  {/* 댓글 감정 분석 피드백 */}
                  <div className="comment-analysis">
                    <h4>댓글 감정 분석 피드백</h4>
                    <ul className="analysis-feedback">
                      {data.aiAnalysis?.sentimentFeedback?.map((feedback, index) => (
                        <li key={index}>{feedback}</li>
                      )) || (
                        <li>인사이트가 준비중입니다...</li>
                      )}
                    </ul>
                  </div>

                  {/* 호감도 수준 */}
                  <div className="sentiment-level">
                    <h4>호감도 수준</h4>
                    <div className="sentiment-display">
                      <span className="sentiment-score">{data.aiAnalysis?.likeScore || '--'}점</span>
                      <div className="sentiment-bar">
                        <div className="sentiment-fill" style={{ height: `${data.aiAnalysis?.likeScore || 0}%` }}></div>
                      </div>
                    </div>
                    <p className="sentiment-description">{data.aiAnalysis?.sentimentDescription || '인사이트가 준비중입니다...'}</p>
                  </div>
                </div>
              </div>

              {/* 비슷한 컨텐츠 섹션 */}
              <div className="similar-content">
                <h3>나의 컨텐츠와 비슷한 컨텐츠</h3>
                <div className="similar-content-list">
                  {data.similarContent && data.similarContent.length > 0 ? (
                    data.similarContent.map((content) => (
                      <ContentCard
                        key={content.contentId}
                        contentId={content.contentId}
                        title={content.title}
                        description={content.description}
                        thumbnailUrl={content.thumbnailUrl}
                        durationSeconds={content.durationSeconds || 0}
                        viewCount={content.totalViews}
                        likeCount={content.totalLikes}
                        publishedAt={content.publishedAt}
                        contentType={content.tags[0] || 'VIDEO'}
                      />
                    ))
                  ) : (
                    <div className="similar-content-empty">
                      <p>유사한 컨텐츠를 찾을 수 없습니다.</p>
                    </div>
                  )}
                </div>
              </div>

              {/* 액션 버튼 */}
              <div className="content-modal-actions">
                <a 
                  href={data.contentUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="content-modal-link-btn"
                >
                  원본 보기
                </a>
                <button 
                  onClick={onClose}
                  className="content-modal-close-action-btn"
                >
                  닫기
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContentModal;