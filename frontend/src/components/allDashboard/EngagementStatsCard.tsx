import React from 'react';
import '../../styles/dashboard/EngagementStatsCard.css';

interface EngagementData {
  platform: string;
  value: number;
  maxValue: number;
  color: string;
}

const EngagementStatsCard: React.FC = () => {
  const engagementData: EngagementData[] = [
    { platform: '인스타', value: 85, maxValue: 100, color: '#8B5CF6' },
    { platform: '유튜브', value: 72, maxValue: 100, color: '#A855F7' },
    { platform: '블로그', value: 45, maxValue: 100, color: '#C084FC' },
  ];

  return (
    <div className="engagement-stats-card">
      <div className="card-header">
        <h3 className="card-title">호감도 수준</h3>
      </div>
      
      <div className="engagement-bars">
        {engagementData.map((item, index) => (
          <div key={index} className="engagement-item">
            <div className="platform-label">{item.platform}</div>
            <div className="bar-container">
              <div 
                className="engagement-bar"
                style={{
                  width: `${(item.value / item.maxValue) * 100}%`,
                  backgroundColor: item.color
                }}
              />
            </div>
            <div className="value-label">{item.value}%</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EngagementStatsCard;
