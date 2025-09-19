import React from 'react';
import '../../styles/dashboard/UserProfileCard.css';

const UserProfileCard: React.FC = () => {
  return (
    <div className="user-profile-card">
      <div className="card-header">
        <h3 className="card-title">환영합니다, 왕왕</h3>
        <p className="card-subtitle">다른 사람들에게 보여지는 정보에요</p>
        <button className="edit-button">수정</button>
      </div>
      
      <div className="profile-content">
        <div className="profile-image">
          <img src="/images/avatar.png" alt="프로필" />
        </div>
        
        <div className="profile-info">
          <p className="bio">안녕하세요 저는 유튜브도 하고 인스타도하는 걍 백수왕이에요</p>
          
          <div className="info-grid">
            <div className="info-item">
              <span className="label">이메일</span>
              <span className="value">wang@example.com</span>
            </div>
            <div className="info-item">
              <span className="label">전화번호</span>
              <span className="value">010-1234-5678</span>
            </div>
            <div className="info-item">
              <span className="label">광고 형태</span>
              <span className="value">짧은 영상, 게시물</span>
            </div>
            <div className="info-item">
              <span className="label">운영 채널</span>
              <span className="value">유튜브, 인스타, 네이버</span>
            </div>
          </div>
          
          <div className="connected-accounts">
            <h4>계정 연결 상태</h4>
            <div className="account-icons">
              <div className="account-icon connected">
                <span>네이버</span>
              </div>
              <div className="account-icon connected">
                <span>인스타</span>
              </div>
              <div className="account-icon disconnected">
                <span>미연결</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserProfileCard;
