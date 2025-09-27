import InfluencerCard from './InfluencerCard';
import '../../styles/features/Advertiser/InfluencerCard.css';
import { useInfluencerSearch } from '../../hooks/search/useInfluencerSearch';

interface InfluencerListProps {
  search: ReturnType<typeof useInfluencerSearch>;
}

export default function InfluencerList({ search }: InfluencerListProps) {
  const { influencers, loading, hasSearched, error, hasMore, loadMore } = search;

  if (!hasSearched) {
    return <div className="il-list"></div>;
  }

  if (loading) {
    return (
      <div className="il-message-container">
        <div className="il-message">
          <div className="il-loading">
            <div className="il-loading-spinner"></div>
            인플루언서 검색 중...
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {error && (
        <div className="il-message-container">
          <div className="il-message il-error">오류: {error}</div>
        </div>
      )}
      {!error && influencers.length === 0 && (
        <div className="il-message-container">
          <div className="il-message">검색 결과가 없습니다.</div>
        </div>
      )}
      <div className="il-list">
        {influencers.map((influencer) => (
          <InfluencerCard key={influencer.influencerId} {...influencer} />
        ))}
      </div>
      {hasMore && !loading && (
        <div className="il-load-more-container">
          <button className="il-load-more-btn" onClick={loadMore}>
            더 많은 인플루언서 보기
          </button>
        </div>
      )}
      {loading && influencers.length > 0 && (
        <div className="il-message-container">
          <div className="il-message">
            <div className="il-loading">
              <div className="il-loading-spinner"></div>
              추가 인플루언서 로딩 중...
            </div>
          </div>
        </div>
      )}
    </>
  );
}