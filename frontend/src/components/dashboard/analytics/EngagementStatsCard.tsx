import React, { useState, useEffect } from 'react';
import { useUserInfo } from '../../../hooks/useUserInfo';
import { useChannelBasicData } from '../../../hooks/useChannelBasicData';
import '../../../styles/dashboard/EngagementStatsCard.css';

const EngagementStatsCard: React.FC = () => {
  const { platformAccounts } = useUserInfo();
  const { channelsData, isLoading } = useChannelBasicData(platformAccounts);
  const [isAnimated, setIsAnimated] = useState(false);

  // 애니메이션 트리거
  useEffect(() => {
    if (channelsData && channelsData.length > 0 && !isLoading) {
      const timer = setTimeout(() => {
        setIsAnimated(true);
      }, 500); // 컴포넌트 마운트 후 500ms 후 애니메이션 시작
      
      return () => clearTimeout(timer);
    }
  }, [channelsData, isLoading]);

  // 실제 연결된 계정의 호감도 데이터 가져오기
  const engagementData = React.useMemo(() => {
    if (!channelsData || channelsData.length === 0) {
      return [];
    }

    const platformNames = {
      'YOUTUBE': '유튜브',
      'INSTAGRAM': '인스타',
      'NAVER': '네이버'
    };

    return channelsData.map((channel) => ({
      platformType: channel.platformType,
      platformName: platformNames[channel.platformType as keyof typeof platformNames] || channel.platformType,
      likeScore: channel.stats.likeScore || 0  // likeScore 사용
    }));
  }, [channelsData]);

  // 로딩 상태 처리
  if (isLoading) {
    return (
      <div className="engagement-stats-card">
        <div className="card-header">
          <h3 className="card-title">호감도 수준</h3>
          <p className="card-subtitle">최근 30일 기준</p>
        </div>
        <div className="loading">데이터를 불러오는 중...</div>
      </div>
    );
  }

  // 연결된 계정이 없는 경우
  if (engagementData.length === 0) {
    return (
      <div className="engagement-stats-card">
        <div className="card-header">
          <h3 className="card-title">호감도 수준</h3>
          <p className="card-subtitle">최근 30일 기준</p>
        </div>
        <div className="no-data">연결된 계정이 없습니다</div>
      </div>
    );
  }

  return (
    <div className="engagement-stats-card">
      <div className="card-header">
        <h3 className="card-title">호감도 수준</h3>
        <p className="card-subtitle">최근 30일 기준</p>
      </div>
      
      <div className="engagement-bars">
        {engagementData.map((item, index) => {
          // 플랫폼별 색상 설정
          const getBarColor = (platformType: string) => {
            switch (platformType) {
              case 'YOUTUBE': return '#53BBD9';
              case 'INSTAGRAM': return '#53BBD9';
              case 'NAVER': return '#53BBD9';
              default: return '#6C757D';
            }
          };

          return (
            <div key={index} className="engagement-item">
              <div className="platform-label">{item.platformName}</div>
              <div className="bar-container">
                <div 
                  className={`engagement-bar ${isAnimated ? 'animated' : ''}`}
                  style={{ 
                    width: isAnimated ? `${item.likeScore}%` : '0%',
                    backgroundColor: getBarColor(item.platformType),
                    animationDelay: `${index * 0.2}s`
                  }} 
                />
              </div>
              <div className="value-label">{item.likeScore}%</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default EngagementStatsCard;
