import React from 'react';
import '../../styles/dashboard/ConnectedAccountsCard.css';

interface AccountData {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

const ConnectedAccountsCard: React.FC = () => {
  const accountData: AccountData[] = [
    { name: '네이버', value: 2008448, percentage: 40, color: '#4A90E2' },
    { name: '인스타', value: 1606759, percentage: 32, color: '#B19CD9' },
    { name: '유튜브', value: 1405914, percentage: 28, color: '#D4A5D4' },
  ];

  const totalValue = accountData.reduce((sum, account) => sum + account.value, 0);

  // 도넛 차트를 위한 SVG 경로 계산
  const radius = 60;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * radius;
  
  let cumulativePercentage = 0;
  const paths = accountData.map((account, index) => {
    const strokeDasharray = `${(account.percentage / 100) * circumference} ${circumference}`;
    const strokeDashoffset = -((cumulativePercentage / 100) * circumference);
    cumulativePercentage += account.percentage;
    
    return {
      ...account,
      strokeDasharray,
      strokeDashoffset,
    };
  });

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
                strokeDasharray={path.strokeDasharray}
                strokeDashoffset={path.strokeDashoffset}
                strokeLinecap="round"
                transform="rotate(-90 70 70)"
              />
            ))}
          </svg>
          <div className="donut-center">
            <div className="total-value">{totalValue.toLocaleString()}회</div>
          </div>
        </div>
        
        <div className="legend">
          {accountData.map((account, index) => (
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
