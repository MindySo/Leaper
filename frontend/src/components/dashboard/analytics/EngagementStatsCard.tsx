import React from 'react';
import '../../../styles/dashboard/EngagementStatsCard.css';

const EngagementStatsCard: React.FC = () => {
  return (
    <div className="engagement-stats-card">
      <div className="card-header">
        <h3 className="card-title">호감도 수준</h3>
        <p className="card-subtitle">최근 30일 기준</p>
      </div>
      
      <div className="stats-content">
        <div className="stat-item">
          <div className="stat-label">유튜브</div>
          <div className="stat-bar">
            <div className="stat-fill" style={{ width: '72%' }} />
          </div>
          <div className="stat-value">72%</div>
        </div>
        
        <div className="stat-item">
          <div className="stat-label">인스타그램</div>
          <div className="stat-bar">
            <div className="stat-fill" style={{ width: '85%' }} />
          </div>
          <div className="stat-value">85%</div>
        </div>
        
        <div className="stat-item">
          <div className="stat-label">네이버</div>
          <div className="stat-bar">
            <div className="stat-fill" style={{ width: '45%' }} />
          </div>
          <div className="stat-value">45%</div>
        </div>
      </div>
    </div>
  );
};

export default EngagementStatsCard;
