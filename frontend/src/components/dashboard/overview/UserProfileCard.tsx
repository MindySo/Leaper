import React, { useEffect, useState } from 'react';
import { useUserInfo } from '../../../hooks/useUserInfo';
import ChannelConnectModal from '../../auth/influencer/ChannelConnectModal';
import '../../../styles/dashboard/UserProfileCard.css';

const UserProfileCard: React.FC = () => {
  const { userInfo, platformAccounts, isLoading, error, fetchUserInfo } = useUserInfo();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const platforms = [
    { id: 'YOUTUBE', name: '유튜브', icon: '/images/youtube-logo.svg' },
    { id: 'INSTAGRAM', name: '인스타그램', icon: '/images/instagram-logo.svg' },
    { id: 'NAVER', name: '네이버', icon: '/images/naver-logo.svg' },
  ];

  useEffect(() => {
    fetchUserInfo();
  }, [fetchUserInfo]);

  const getConnectedAccount = (platformId: string) => {
    return platformAccounts.find(account => account.platformTypeId === platformId);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
  };

  if (isLoading) {
    return (
      <div className="user-profile-card">
        <div className="loading">사용자 정보를 불러오는 중...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="user-profile-card">
        <div className="error">{error}</div>
      </div>
    );
  }

  if (!userInfo) {
    return (
      <div className="user-profile-card">
        <div className="error">사용자 정보가 없습니다.</div>
      </div>
    );
  }

  return (
    <div className="user-profile-card">
      <div className="card-header">
        <button className="edit-button">수정</button>
      </div>
      
      <div className="profile-content">
        <div className="profile-top">
          <div className="profile-image">
            <img 
              src={userInfo.influencerProfileImageUrl || "/images/avatar.png"} 
              alt="프로필" 
            />
            <div className="camera-icon">📷</div>
          </div>
          <div className="profile-nickname">{userInfo.nickname}</div>
        </div>
        
        <div className="profile-bio">
          <textarea 
            value={userInfo.bio}
            readOnly
            className="bio-textarea"
          />
        </div>
        
        <div className="profile-bottom">
          <div className="personal-info">
            <h5 className="section-title">기본정보</h5>
            <div className="info-item">
              <span className="label">EMAIL</span>
              <span className="value">{userInfo.email}</span>
            </div>
            <div className="info-item">
              <span className="label">birth</span>
              <span className="value">{userInfo.birthday}</span>
            </div>
          </div>
          
          <div className="connected-accounts">
            <div className="accounts-header">
              <button 
                className="connect-accounts-button"
                onClick={() => setIsModalOpen(true)}
              >
                채널 연동하기
              </button>
            </div>
            <div className="account-list">
              {platforms.map((platform) => {
                const connectedAccount = getConnectedAccount(platform.id);
                const isConnected = !!connectedAccount;

                return (
                  <div key={platform.id} className={`account-item ${isConnected ? 'connected' : 'disconnected'}`}>
                    <div className="account-logo">
                      <img 
                        src={platform.icon} 
                        alt={platform.name}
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
                        {platform.id === 'YOUTUBE' ? '📺' : platform.id === 'INSTAGRAM' ? '📷' : '📝'}
                      </span>
                    </div>
                    <div className="account-info">
                      <span className="account-name">
                        {isConnected ? `${connectedAccount.accountNickname} 계정 연결` : '계정 미연결'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <ChannelConnectModal
          isOpen={isModalOpen}
          onClose={handleModalClose}
          userName={userInfo.nickname}
        />
      )}
    </div>
  );
};

export default UserProfileCard;
