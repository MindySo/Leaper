import React, { useState, useEffect } from 'react';
import { getInfluencerProfile } from '../../api/user/influencerProfile';
import { getDailyAccountInsight } from '../../api/channel/channel';
import CircularProgress from '../chat/CircularProgress';
import type { InfluencerInfo } from '../../types/auth';
import '../../styles/features/Advertiser/InfluencerDetailModal.css';

interface InfluencerDetailModalProps {
  influencerId: number;
  nickname: string;
  profileImage?: string;
  isOpen: boolean;
  onClose: () => void;
}

interface AccountInsight {
  platformTypeId: string;
  likeScore: number;
}

const InfluencerDetailModal: React.FC<InfluencerDetailModalProps> = ({
  influencerId,
  nickname,
  profileImage,
  isOpen,
  onClose
}) => {
  const [profileData, setProfileData] = useState<InfluencerInfo | null>(null);
  const [accountInsights, setAccountInsights] = useState<AccountInsight[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && influencerId) {
      fetchProfileData();
    }
  }, [isOpen, influencerId]);

  useEffect(() => {
    setProfileData(null);
    setAccountInsights([]);
    setError(null);
  }, [influencerId]);

  const fetchProfileData = async () => {
    if (!influencerId) {
      console.log('influencerId가 없습니다:', influencerId);
      return;
    }

    console.log('프로필 조회 시작:', { influencerId, nickname });

    try {
      setLoading(true);
      setError(null);

      console.log('인플루언서 프로필 조회 중:', influencerId);
      const profileData = await getInfluencerProfile(influencerId);
      console.log('조회된 프로필 데이터:', profileData);
      setProfileData(profileData);

      // 계정별 호감도 점수 가져오기
      try {
        console.log('호감도 점수 조회 중:', influencerId);
        const insightResponse = await getDailyAccountInsight(influencerId);
        console.log('조회된 인사이트 데이터:', insightResponse);

        if (insightResponse.status === 'SUCCESS' && insightResponse.data.length > 0) {
          const insights: AccountInsight[] = insightResponse.data.map((account: any) => ({
            platformTypeId: account.platformTypeId || account.platformType || '알 수 없음',
            likeScore: account.likeScore || 0
          }));
          setAccountInsights(insights);
        }
      } catch (insightError) {
        console.log('호감도 점수 조회 실패:', insightError);
      }
    } catch (err) {
      setError('프로필 정보를 불러올 수 없습니다.');
      console.error('Failed to fetch profile data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="influencer-modal-backdrop" onClick={handleBackdropClick}>
      <div className="influencer-modal">
        <div className="influencer-modal-header">
          <h2>인플루언서 정보</h2>
          <button className="influencer-modal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="influencer-modal-content">
          {loading ? (
            <div className="influencer-modal-loading">프로필 로딩 중...</div>
          ) : error ? (
            <div className="influencer-modal-error">{error}</div>
          ) : profileData ? (
            <div className="idm-profile-content">
              <div className="idm-profile-header">
                <div className="idm-profile-avatar">
                  {(profileData?.influencerProfileImageUrl || profileImage) ? (
                    <img
                      src={profileData?.influencerProfileImageUrl || profileImage}
                      alt={profileData?.nickname || nickname}
                    />
                  ) : (
                    <div className="idm-default-avatar">
                      <svg width="60" height="60" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                      </svg>
                    </div>
                  )}
                </div>
                <div className="idm-profile-basic-info">
                  <h3 className="idm-profile-name">
                    {profileData ? profileData.nickname : nickname}
                  </h3>
                  <span className="idm-profile-type">인플루언서</span>
                </div>
              </div>

              {profileData && (
                <div className="idm-profile-bio">
                  {profileData.bio || '소개가 없습니다.'}
                </div>
              )}

              {profileData && (
                <>
                  <div className="idm-info-item">
                    <span className="label">이메일</span>
                    <span className="value">{profileData.email}</span>
                  </div>
                  <div className="idm-info-item">
                    <span className="label">성별</span>
                    <span className="value">{profileData.gender === 'MALE' ? '남성' : '여성'}</span>
                  </div>
                  <div className="idm-info-item">
                    <span className="label">생년월일</span>
                    <span className="value">{profileData.birthday}</span>
                  </div>
                </>
              )}

              {accountInsights.length > 0 && accountInsights.map((insight, index) => (
                <div key={index} className="idm-info-item idm-insight-item">
                  <span className="label">
                    {insight.platformTypeId === 'YOUTUBE' ? '유튜브' :
                     insight.platformTypeId === 'INSTAGRAM' ? '인스타그램' :
                     insight.platformTypeId === 'NAVER' ? '네이버' : insight.platformTypeId} 호감도
                  </span>
                  <div className="idm-insight-chart-wrapper">
                    <CircularProgress
                      score={insight.likeScore}
                      size={60}
                      strokeWidth={6}
                      label=""
                      platform={insight.platformTypeId}
                    />
                    <div className="idm-insight-score-text">
                      {insight.likeScore}점
                      <br />
                      <span className="idm-insight-level">
                        ({insight.likeScore >= 80 ? '매우 높음' :
                         insight.likeScore >= 60 ? '높음' :
                         insight.likeScore >= 40 ? '보통' : '낮음'})
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="idm-profile-fallback">
              <div className="idm-profile-header">
                <div className="idm-profile-avatar">
                  {profileImage ? (
                    <img src={profileImage} alt={nickname} />
                  ) : (
                    <div className="idm-default-avatar">
                      <svg width="60" height="60" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                      </svg>
                    </div>
                  )}
                </div>
                <div className="idm-profile-basic-info">
                  <h3 className="idm-profile-name">{nickname}</h3>
                  <span className="idm-profile-type">인플루언서</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InfluencerDetailModal;