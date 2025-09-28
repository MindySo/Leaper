import React from 'react';
import { useUserInfo } from '../../../hooks/useUserInfo';
import { useChannelBasicData } from '../../../hooks/useChannelBasicData';
import DashboardGrid from './DashboardGrid';
import { ChannelList } from '../channels';
import '../../../styles/dashboard/Dashboard.css';

const DashboardContainer: React.FC = () => {
  const { platformAccounts } = useUserInfo();
  const { channelsData, isLoading, error } = useChannelBasicData(platformAccounts);

  return (
    <div className="dashboard-container">
      <DashboardGrid 
        channelsData={channelsData}
        isLoading={isLoading}
        error={error}
      />
      
      {/* 채널별 리스트 섹션 */}
      <div className="channel-list-section">
        <ChannelList 
          channelsData={channelsData}
          isLoading={isLoading}
          error={error}
        />
      </div>
    </div>
  );
};

export default DashboardContainer;
