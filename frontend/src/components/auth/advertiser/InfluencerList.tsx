import React from 'react';
import InfluencerCard from './InfluencerCard';
import '../../../styles/features/Advertiser/InfluencerCard.css';
import { useInfluencerSearch } from '../../../hooks/useInfluencerSearch';

interface InfluencerListProps {
  search: ReturnType<typeof useInfluencerSearch>;
}

export default function InfluencerList({ search }: InfluencerListProps) {
  const { influencers, loading, hasSearched, error } = search;

  if (!hasSearched) {
    return <div className="il-list"></div>;
  }

  return (
    <>
      {loading && (
        <div className="il-message-container">
          <div className="il-message">검색 중...</div>
        </div>
      )}
      {error && (
        <div className="il-message-container">
          <div className="il-message il-error">오류: {error}</div>
        </div>
      )}
      {!loading && !error && influencers.length === 0 && (
        <div className="il-message-container">
          <div className="il-message">검색 결과가 없습니다.</div>
        </div>
      )}
      <div className="il-list">
        {influencers.map((influencer) => (
          <InfluencerCard key={influencer.influencerId} {...influencer} />
        ))}
      </div>
    </>
  );
}