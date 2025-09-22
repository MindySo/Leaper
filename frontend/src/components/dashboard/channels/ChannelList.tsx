import React from 'react';
import { useUserInfo, useChannelData } from '../../../hooks';
import ChannelBasicInfo from './ChannelBasicInfo';
import RecentPosts from './RecentPosts';
import '../../../styles/dashboard/ChannelList.css';

const ChannelList: React.FC = () => {
  const { platformAccounts } = useUserInfo();
  const { channelsData, isLoading, error } = useChannelData(platformAccounts);

  if (isLoading) {
    return (
      <div className="channel-list">
        <div className="loading">채널 정보를 불러오는 중...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="channel-list">
        <div className="error">{error}</div>
      </div>
    );
  }

  if (channelsData.length === 0) {
    return (
      <div className="channel-list">
        <div className="no-channels">
          <h3>연결된 채널이 없습니다</h3>
          <p>채널을 연결하면 여기에 표시됩니다.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="channel-list">
      <h2 className="channel-list-title">연결된 채널</h2>
      {channelsData.map((channel, index) => (
        <div key={`${channel.platformType}-${index}`} className="channel-section">
          <div className="channel-layout">
            <div className="channel-basic-info-wrapper">
              <ChannelBasicInfo
                platformType={channel.platformType}
                accountNickname={channel.accountNickname}
                stats={channel.stats}
              />
            </div>
            <div className="channel-posts-wrapper">
              <RecentPosts
                platformType={channel.platformType}
                posts={channel.recentPosts}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ChannelList;
