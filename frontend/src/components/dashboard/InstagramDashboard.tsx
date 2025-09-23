import React, { useEffect } from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import { useChannelData } from '../../hooks/useChannelData';
import '../../styles/dashboard/InstagramDashboard.css';
import MyPopularContent from './MyPopularContent';
import InstagramTrends from './InstagramTrends';
import AllContent from './AllContent';
const InstagramDashboard: React.FC = () => {
  const { userInfo, platformAccounts, fetchUserInfo } = useUserInfo();
  const { channelsData } = useChannelData(platformAccounts);

  useEffect(() => {
    fetchUserInfo();
  }, [fetchUserInfo]);

  // 인스타그램 계정 및 데이터
  const instagramAccount = platformAccounts.find(
    account => account.platformTypeId === 'INSTAGRAM'
  );
  const instagramData = channelsData.find(
    channel => channel.platformType === 'INSTAGRAM'
  );

  return (
    <div className="insta-dash-container">
      <div className="insta-dash-layout">
        {/* 왼쪽: 4개 카드 2x2 그리드 */}
        <div className="insta-dash-left">
          {/* 프로필 이미지 카드 */}
          <div className="insta-card insta-image-card">
            {instagramAccount?.accountProfileImageUrl || userInfo?.influencerProfileImageUrl ? (
              <img
                src={
                  instagramAccount?.accountProfileImageUrl ||
                  userInfo?.influencerProfileImageUrl
                }
                alt="프로필 이미지"
                className="insta-profile-img"
              />
            ) : (
              <div className="insta-no-image">이미지 없음</div>
            )}
          </div>

          {/* 프로필 정보 카드 */}
          <div className="insta-card insta-info-card">
            <h2 className="insta-profile-name">
              {instagramAccount?.accountNickname ||
                userInfo?.nickname ||
                'Unknown'}
            </h2>
            <p className="insta-profile-category">
              {userInfo?.bio || 'IT 크리에이터'}
            </p>
            <div className="insta-stats">
              <div className="insta-stat">
                <span className="insta-stat-label">팔로워</span>
                <span className="insta-stat-value">
                  {instagramData?.stats?.totalFollowers?.toLocaleString() || '0'}
                </span>
              </div>
              <div className="insta-stat">
                <span className="insta-stat-label">팔로잉</span>
                <span className="insta-stat-value">
                  {instagramData?.stats?.totalFollowing?.toLocaleString() || '0'}
                </span>
              </div>
              <div className="insta-stat">
                <span className="insta-stat-label">게시물</span>
                <span className="insta-stat-value">
                  {instagramData?.stats?.totalPosts?.toLocaleString() || '0'}
                </span>
              </div>
            </div>
          </div>

          {/* 호감도 수준 카드 */}
          <div className="insta-card insta-favorability-card">
            <h3 className="insta-card-title">호감도 수준</h3>
            <div className="insta-score-section">
              <div className="insta-score-display">
                <span className="insta-score-number">
                  {instagramData?.stats?.likeScore || 0}
                </span>
                <span className="insta-score-unit">점</span>
              </div>
              <div className="insta-score-bar">
                <div
                  className="insta-score-fill"
                  style={{ 
                    height: `${Math.min((instagramData?.stats?.likeScore || 0), 100)}%` 
                  }}
                ></div>
              </div>
            </div>
            <p className="insta-score-desc">
              {(() => {
                const score = instagramData?.stats?.likeScore || 0;
                if (score >= 80) return '내 게시물의 호감도가 매우 높습니다';
                if (score >= 60) return '내 게시물의 호감도가 높은 편입니다';
                if (score >= 40) return '내 게시물의 호감도가 보통입니다';
                return '내 게시물의 호감도를 높여보세요';
              })()}
            </p>
          </div>

          {/* 컨텐츠 유형 분석 카드 */}
          <div className="insta-card insta-content-card">
            <h3 className="insta-card-title">컨텐츠 유형 분석</h3>
            <div className="insta-chart-container">
              <div className="insta-donut-chart">
                <svg viewBox="0 0 100 100" className="insta-pie-chart">
                  <circle
                    cx="50"
                    cy="50"
                    r="30"
                    fill="none"
                    stroke="#8B5FBF"
                    strokeWidth="20"
                    strokeDasharray="84.78 251.33"
                    strokeDashoffset="25"
                    transform="rotate(-90 50 50)"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="30"
                    fill="none"
                    stroke="#A78BFA"
                    strokeWidth="20"
                    strokeDasharray="60.31 251.33"
                    strokeDashoffset="-59.78"
                    transform="rotate(-90 50 50)"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="30"
                    fill="none"
                    stroke="#C4B5FD"
                    strokeWidth="20"
                    strokeDasharray="43.35 251.33"
                    strokeDashoffset="-120.09"
                    transform="rotate(-90 50 50)"
                  />
                </svg>
            
              </div>
              <div className="insta-chart-legend">
                <div className="insta-legend-item">
                  <span
                    className="insta-legend-dot"
                    style={{ backgroundColor: '#8B5FBF' }}
                  ></span>
                  <span className="insta-legend-text">콘텐츠</span>
                  <span className="insta-legend-percent">45%</span>
                </div>
                <div className="insta-legend-item">
                  <span
                    className="insta-legend-dot"
                    style={{ backgroundColor: '#A78BFA' }}
                  ></span>
                  <span className="insta-legend-text">일상</span>
                  <span className="insta-legend-percent">32%</span>
                </div>
                <div className="insta-legend-item">
                  <span
                    className="insta-legend-dot"
                    style={{ backgroundColor: '#C4B5FD' }}
                  ></span>
                  <span className="insta-legend-text">기타</span>
                  <span className="insta-legend-percent">23%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 오른쪽: 차트 영역 */}
        <div className="insta-dash-right">
          <div className="insta-card insta-chart-card">
            <h3 className="insta-card-title">인스타그램 조회수 차트</h3>
            <div className="insta-line-chart">
              <svg viewBox="0 0 400 200" className="insta-chart-svg">
                {/* 그리드 라인 */}
                {[0, 1, 2, 3, 4].map(i => (
                  <line
                    key={i}
                    x1="40"
                    y1={40 + i * 30}
                    x2="360"
                    y2={40 + i * 30}
                    stroke="#f0f0f0"
                    strokeWidth="1"
                  />
                ))}
                <polyline
                  fill="none"
                  stroke="#9CA3AF"
                  strokeWidth="2"
                  points="40,160 70,150 100,140 130,130 160,120 190,110 220,100 250,90 280,80 310,70 340,60 360,50"
                />
                {['01','02','03','04','05','06','07','08','09','10','11','12'].map((month, index) => (
                  <text
                    key={index}
                    x={40 + index * 27}
                    y="195"
                    textAnchor="middle"
                    fontSize="10"
                    fill="#666"
                  >
                    {month}
                  </text>
                ))}
              </svg>
              <div className="insta-chart-legend">
                <div className="insta-legend-item">
                  <span
                    className="insta-legend-dot"
                    style={{ backgroundColor: '#9CA3AF' }}
                  ></span>
                  <span className="insta-legend-text">인스타</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 하단 섹션 */}
      <div className="insta-bottom-section">
        <MyPopularContent />
        <InstagramTrends />
      </div>

      {/* 모든 컨텐츠 섹션 */}
      <AllContent />
    </div>
  );
};

export default InstagramDashboard;
