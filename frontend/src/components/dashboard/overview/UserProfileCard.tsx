import React, { useEffect, useState, useRef } from 'react';
import { useUserInfo } from '../../../hooks/useUserInfo';
import { useInfluencerAuth } from '../../../hooks/auth/influencer';
import ChannelConnectModal from '../../auth/influencer/ChannelConnectModal';
import '../../../styles/dashboard/UserProfileCard.css';

const UserProfileCard: React.FC = () => {
  const { userInfo, platformAccounts, isLoading, error, fetchUserInfo } = useUserInfo();
  const { updateProfile, isUpdating, updateError } = useInfluencerAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // 수정 모드 상태
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    nickname: '',
    email: '',
    bio: '',
    birthDate: '',
    gender: 'MALE' as 'MALE' | 'FEMALE',
    profileImage: null as File | null
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // 수정 모드 시작
  const handleEditStart = () => {
    if (userInfo) {
      setEditData({
        nickname: userInfo.nickname || '',
        email: userInfo.email || '',
        bio: userInfo.bio || '',
        birthDate: userInfo.birthday || '',
        gender: (userInfo.gender as 'MALE' | 'FEMALE') || 'MALE',
        profileImage: null
      });
      setIsEditing(true);
    }
  };

  // 수정 취소
  const handleEditCancel = () => {
    setIsEditing(false);
    setEditData({
      nickname: '',
      email: '',
      bio: '',
      birthDate: '',
      gender: 'MALE',
      profileImage: null
    });
  };

  // 수정 저장
  const handleEditSave = async () => {
    // null을 undefined로 변환하여 타입 호환성 확보
    const updateData = {
      ...editData,
      profileImage: editData.profileImage || undefined
    };
    
    const success = await updateProfile(updateData);
    if (success) {
      setIsEditing(false);
    }
  };

  // 파일 선택
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setEditData(prev => ({ ...prev, profileImage: file }));
    }
  };

  // 프로필 이미지 클릭
  const handleProfileImageClick = () => {
    if (isEditing && fileInputRef.current) {
      fileInputRef.current.click();
    }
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
    <div className={`user-profile-card ${isEditing ? 'editing' : ''}`}>
      <div className="card-header">
        {isEditing ? (
          <div className="edit-buttons">
            <button 
              className="cancel-button" 
              onClick={handleEditCancel}
              disabled={isUpdating}
            >
              취소
            </button>
            <button 
              className="save-button" 
              onClick={handleEditSave}
              disabled={isUpdating}
            >
              {isUpdating ? '저장 중...' : '저장'}
            </button>
          </div>
        ) : (
          <button className="edit-button" onClick={handleEditStart}>
            수정
          </button>
        )}
      </div>
      
      <div className="profile-content">
        <div className="profile-top">
          <div className="profile-image" onClick={handleProfileImageClick}>
            <img 
              src={
                editData.profileImage 
                  ? URL.createObjectURL(editData.profileImage)
                  : userInfo.influencerProfileImageUrl || "/images/avatar.png"
              } 
              alt="프로필" 
            />
            {isEditing && <div className="camera-icon">📷</div>}
          </div>
          <div className="profile-nickname">
            {isEditing ? (
              <input
                type="text"
                value={editData.nickname}
                onChange={(e) => setEditData(prev => ({ ...prev, nickname: e.target.value }))}
                className="edit-input"
              />
            ) : (
              userInfo.nickname
            )}
          </div>
        </div>
        
        <div className="profile-bio">
          <textarea 
            value={isEditing ? editData.bio : userInfo.bio}
            readOnly={!isEditing}
            onChange={isEditing ? (e) => setEditData(prev => ({ ...prev, bio: e.target.value })) : undefined}
            className="bio-textarea"
            placeholder={isEditing ? "한 줄 소개를 입력하세요" : ""}
          />
        </div>
        
        <div className="profile-bottom">
          <div className="personal-info">
            <h5 className={`section-title ${isEditing ? 'editing' : ''}`}>기본정보</h5>
            <div className="info-item">
              <span className="label">EMAIL</span>
              {isEditing ? (
                <input
                  type="email"
                  value={editData.email}
                  onChange={(e) => setEditData(prev => ({ ...prev, email: e.target.value }))}
                  className="edit-input"
                />
              ) : (
                <span className="value">{userInfo.email}</span>
              )}
            </div>
            <div className="info-item">
              <span className="label">birth</span>
              {isEditing ? (
                <input
                  type="date"
                  value={editData.birthDate}
                  onChange={(e) => setEditData(prev => ({ ...prev, birthDate: e.target.value }))}
                  className="edit-input"
                />
              ) : (
                <span className="value">{userInfo.birthday}</span>
              )}
            </div>
            {isEditing && (
              <div className="info-item">
                <span className="label">gender</span>
                <select
                  value={editData.gender}
                  onChange={(e) => setEditData(prev => ({ ...prev, gender: e.target.value as 'MALE' | 'FEMALE' }))}
                  className="edit-input"
                >
                  <option value="MALE">남성</option>
                  <option value="FEMALE">여성</option>
                </select>
              </div>
            )}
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

      {/* 숨겨진 파일 입력 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
      />

      {/* 에러 메시지 */}
      {updateError && (
        <div className="error-message">
          {updateError}
        </div>
      )}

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
