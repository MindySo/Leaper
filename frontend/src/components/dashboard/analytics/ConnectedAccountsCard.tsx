import React, { useState, useEffect } from 'react';
import { useUserInfo, useChannelData } from '../../../hooks';
import '../../../styles/dashboard/ConnectedAccountsCard.css';

interface AccountData {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

const ConnectedAccountsCard: React.FC = () => {
  const { platformAccounts } = useUserInfo();
  const { channelsData, isLoading } = useChannelData(platformAccounts);
  const [isAnimated, setIsAnimated] = useState(false);

  // 애니메이션 트리거
  useEffect(() => {
    if (channelsData && channelsData.length > 0 && !isLoading) {
      const timer = setTimeout(() => {
        setIsAnimated(true);
      }, 300); // 컴포넌트 마운트 후 300ms 후 애니메이션 시작
      
      return () => clearTimeout(timer);
    }
  }, [channelsData, isLoading]);

  // 실제 연결된 계정 데이터로 변환
  const accountData: AccountData[] = React.useMemo(() => {
    if (!channelsData || channelsData.length === 0) {
      return [];
    }

    console.log('🔍 ConnectedAccountsCard - channelsData:', channelsData);

    const platformColors = {
      'YOUTUBE': '#EE3E37',
      'INSTAGRAM': '#6C4FE5',
      'NAVER': '#03C75A'
    };

    const platformNames = {
      'YOUTUBE': '유튜브',
      'INSTAGRAM': '인스타',
      'NAVER': '네이버'
    };

    const mappedData = channelsData.map((channel) => {
      const totalViews = channel.stats.totalViews || 0;
      console.log(`📊 ${channel.platformType} - totalViews:`, totalViews, 'type:', typeof totalViews);
      
      return {
        name: platformNames[channel.platformType as keyof typeof platformNames] || channel.platformType,
        value: totalViews,
        percentage: 0, // 아래에서 계산
        color: platformColors[channel.platformType as keyof typeof platformColors] || '#999999'
      };
    });

    console.log('🎯 ConnectedAccountsCard - mappedData:', mappedData);
    return mappedData;
  }, [channelsData]);

  const totalValue = accountData.reduce((sum, account) => {
    console.log(`➕ 합산: ${account.name} = ${account.value} (누적: ${sum} + ${account.value} = ${sum + account.value})`);
    return sum + account.value;
  }, 0);
  
  console.log('🎯 ConnectedAccountsCard - totalValue:', totalValue);

  // 백분율 계산 (소수점 첫째 자리까지)
  const accountDataWithPercentage = accountData.map(account => ({
    ...account,
    percentage: totalValue > 0 ? Math.round((account.value / totalValue) * 100 * 10) / 10 : 0
  }));

  // 도넛 차트를 위한 SVG 경로 계산
  const radius = 60;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * radius;
  
  let cumulativePercentage = 0;
  const paths = accountDataWithPercentage.map((account, index) => {
    const strokeDasharray = `${(account.percentage / 100) * circumference} ${circumference}`;
    const strokeDashoffset = -((cumulativePercentage / 100) * circumference);
    cumulativePercentage += account.percentage;
    
    return {
      ...account,
      strokeDasharray,
      strokeDashoffset,
      animationDelay: index * 0.2, // 각 섹션마다 0.2초씩 지연
    };
  });

  // 로딩 상태 처리
  if (isLoading) {
    return (
      <div className="connected-accounts-card">
        <div className="card-header">
          <h3 className="card-title">현재 연결된 계정</h3>
          <p className="card-subtitle">계정 규모에 따라 시각적으로 다르게 보이요 :)</p>
        </div>
        <div className="loading">데이터를 불러오는 중...</div>
      </div>
    );
  }

  // 연결된 계정이 없는 경우
  if (accountDataWithPercentage.length === 0) {
    return (
      <div className="connected-accounts-card">
        <div className="card-header">
          <h3 className="card-title">현재 연결된 계정</h3>
          <p className="card-subtitle">계정 규모에 따라 시각적으로 다르게 보이요 :)</p>
        </div>
        <div className="no-accounts">연결된 계정이 없습니다</div>
      </div>
    );
  }

  return (
    <div className="connected-accounts-card">
      <div className="card-header">
        <h3 className="card-title">현재 연결된 계정</h3>
        <p className="card-subtitle">계정 규모에 따라 시각적으로 다르게 보이요 :)</p>
      </div>
      
      <div className="donut-chart-container">
        <div className="donut-chart">
          <svg width="140" height="140" viewBox="0 0 140 140">
            {paths.map((path, index) => (
              <circle
                key={index}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={path.color}
                strokeWidth={strokeWidth}
                strokeDasharray={isAnimated ? path.strokeDasharray : `0 ${circumference}`}
                strokeDashoffset={isAnimated ? path.strokeDashoffset : -circumference}
                strokeLinecap="butt"
                transform="rotate(-90 70 70)"
                className="donut-segment"
                style={{
                  '--target-dasharray': path.strokeDasharray,
                  '--target-dashoffset': path.strokeDashoffset,
                  animationDelay: `${path.animationDelay}s`,
                  animationPlayState: isAnimated ? 'running' : 'paused'
                } as React.CSSProperties}
              />
            ))}
          </svg>
                <div className="donut-center">
                  <div>
                    <div className="total-value">{totalValue.toLocaleString()}</div>
                    <div className="total-label">총 조회수</div>
                  </div>
                </div>
        </div>
        
        <div className="legend">
          {accountDataWithPercentage.map((account, index) => (
            <div key={index} className="legend-item">
              <div className="legend-color" style={{ backgroundColor: account.color }}></div>
              <div className="legend-info">
                <span className="legend-name">{account.name}</span>
                <span className="legend-percentage">{account.percentage}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ConnectedAccountsCard;
