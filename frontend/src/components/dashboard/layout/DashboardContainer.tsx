import React from 'react';
import DashboardGrid from './DashboardGrid';
import { ChannelList } from '../channels';
import '../../../styles/dashboard/Dashboard.css';

const DashboardContainer: React.FC = () => {
  return (
    <div className="dashboard-container">
      <DashboardGrid />
      
      {/* 채널별 리스트 섹션 */}
      <div className="channel-list-section">
        <ChannelList />
      </div>
    </div>
  );
};

export default DashboardContainer;
