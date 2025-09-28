import React from 'react';
import { UserProfileCard, ChannelViewsChart } from '../overview';
import { ConnectedAccountsCard, EngagementStatsCard, PopularKeywordsCard } from '../analytics';
import type { ChannelData } from '../../../types';
import '../../../styles/dashboard/Dashboard.css';

interface DashboardGridProps {
  channelsData: ChannelData[];
  isLoading: boolean;
  error: string | null;
}

const DashboardGrid: React.FC<DashboardGridProps> = ({ channelsData, isLoading, error }) => {
  return (
    <div className="dashboard-grid">
      {/* 좌측 상단: 사용자 프로필 카드 */}
      <div className="grid-item profile-card">
        <UserProfileCard />
      </div>
      
      {/* 우측 상단: 채널별 조회수 비교 차트 */}
      <div className="grid-item chart-card">
        <ChannelViewsChart />
      </div>
      
      {/* 좌측 하단: 현재 연결된 계정 요약 */}
      <div className="grid-item accounts-card">
        <ConnectedAccountsCard 
          channelsData={channelsData}
          isLoading={isLoading}
          error={error}
        />
      </div>
      
      {/* 중앙 하단: 호감도 수준 */}
      <div className="grid-item engagement-card">
        <EngagementStatsCard 
          channelsData={channelsData}
          isLoading={isLoading}
          error={error}
        />
      </div>
      
      {/* 우측 하단: 인기 제목 키워드 TOP 3 */}
      <div className="grid-item keywords-card">
        <PopularKeywordsCard />
      </div>
    </div>
  );
};

export default DashboardGrid;
