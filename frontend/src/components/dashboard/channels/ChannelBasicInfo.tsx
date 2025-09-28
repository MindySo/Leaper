import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { ChannelBasicInfoProps } from '../../../types';
import '../../../styles/dashboard/ChannelBasicInfo.css';

const ChannelBasicInfo: React.FC<ChannelBasicInfoProps> = ({
  platformType,
  accountNickname,
  stats
}) => {
  const navigate = useNavigate();

  const handlePlatformClick = () => {
    switch (platformType) {
      case 'YOUTUBE':
        navigate('/dashboard/youtube');
        break;
      case 'INSTAGRAM':
        navigate('/dashboard/instagram');
        break;
      case 'NAVER':
        navigate('/dashboard/blog');
        break;
      default:
        break;
    }
  };
  const getPlatformInfo = () => {
    switch (platformType) {
      case 'YOUTUBE':
        return {
          name: '유튜브',
          logo: '/images/youtube-logo.svg',
          fallback: '📺',
          stats: [
            { label: '총조회수', value: `${stats.totalViews?.toLocaleString() || 0}회` },
            { label: '총 구독자', value: `${stats.totalSubscribers?.toLocaleString() || 0}명` },
            { label: '총 영상 개수', value: `${stats.totalPosts || 0}개` }
          ]
        };
      case 'INSTAGRAM':
        return {
          name: '인스타그램',
          logo: '/images/instagram-logo.svg',
          fallback: '📷',
          stats: [
            { label: '총조회수', value: `${stats.totalViews?.toLocaleString() || 0}회` },
            { label: '팔로워', value: `${stats.totalFollowers?.toLocaleString() || 0}명` },
            { label: '총 게시물 개수', value: `${stats.totalPosts || 0}개` }
          ]
        };
      case 'NAVER':
        return {
          name: '네이버',
          logo: '/images/naver-logo.svg',
          fallback: '📝',
          stats: [
            { label: '총방문수', value: `${stats.totalViews?.toLocaleString() || 0}회` },
            { label: '이웃수', value: `${stats.totalNeighbors?.toLocaleString() || 0}명` },
            { label: '총 게시물 개수', value: `${stats.totalPosts || 0}개` }
          ]
        };
      default:
        return {
          name: '알 수 없음',
          logo: '',
          fallback: '❓',
          stats: []
        };
    }
  };

  const platformInfo = getPlatformInfo();

  return (
    <div className="channel-basic-info" onClick={handlePlatformClick}>
      <div className="channel-header">
        <div className="channel-logo">
          <img
            src={platformInfo.logo}
            alt={platformInfo.name}
            className="platform-logo"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              const nextElement = e.currentTarget.nextElementSibling as HTMLElement;
              if (nextElement) {
                nextElement.style.display = 'block';
              }
            }}
          />
          <span className="platform-fallback" style={{ display: 'none' }}>
            {platformInfo.fallback}
          </span>
        </div>
        <div className="channel-title">{accountNickname}</div>
      </div>
      
      <div className="channel-stats">
        {platformInfo.stats.map((stat, index) => (
          <div key={index} className="stat-item">
            <span className="stat-label">{stat.label}:</span>
            <span className="stat-value">{stat.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ChannelBasicInfo;
