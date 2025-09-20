import React, { useEffect } from 'react';
import { useUserInfo } from '../../hooks/useUserInfo';
import '../../styles/dashboard/UserProfileCard.css';

const UserProfileCard: React.FC = () => {
  const { userInfo, platformAccounts, isLoading, error, fetchUserInfo } = useUserInfo();

  useEffect(() => {
    fetchUserInfo();
  }, [fetchUserInfo]);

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
        <h3 className="card-title">환영합니다, {userInfo.nickname}</h3>
        <p className="card-subtitle">다른 사람들에게 보여지는 정보에요</p>
        <button className="edit-button">수정</button>
      </div>
      
      <div className="profile-content">
        <div className="profile-image">
          <img 
            src={userInfo.influencerProfileImageUrl || "/images/avatar.png"} 
            alt="프로필" 
          />
          <div className="profile-nickname">{userInfo.nickname}</div>
        </div>
        
        <div className="profile-info">
          <div className="info-grid">
            <div className="info-item">
              <span className="label">이메일</span>
              <span className="value">{userInfo.email}</span>
            </div>
            <div className="info-item">
              <span className="label">생년월일</span>
              <span className="value">{userInfo.birthday}</span>
            </div>
            <div className="info-item full-width">
              <span className="label">한줄소개</span>
              <span className="value">{userInfo.bio}</span>
            </div>
          </div>
          
          <div className="connected-accounts">
            <h4>계정 연결 상태</h4>
            <div className="account-icons">
              {platformAccounts.length > 0 ? (
                platformAccounts.map((account) => (
                  <div key={account.platformAccountId} className="account-icon connected">
                    <div className="platform-badge">
                      <span className="platform-type">{account.platformTypeId}</span>
                      <span className="channel-name">{account.accountNickname}</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="account-icon disconnected">
                  <span>연결된 계정 없음</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfileCard;
