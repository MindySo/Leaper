import React, { useState, useEffect } from 'react';
import { getInfluencerProfile } from '../../api/user/influencerProfile';
import { getDailyAccountInsight } from '../../api/channel/channel';
import CircularProgress from './CircularProgress';
import type { InfluencerInfo } from '../../types/auth';
import '../../styles/chat/ProfileHoverCard.css';

interface ProfileHoverCardProps {
  partnerNickname: string;
  partnerProfileImage?: string;
  userType: 'influencer' | 'advertiser';
  partnerId?: number;
  isVisible: boolean;
}

const ProfileHoverCard: React.FC<ProfileHoverCardProps> = ({
  partnerNickname,
  partnerProfileImage,
  userType,
  partnerId,
  isVisible
}) => {
  const [profileData, setProfileData] = useState<InfluencerInfo | null>(null);
  const [favorabilityScore, setFavorabilityScore] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isVisible && partnerId) {
      fetchProfileData();
    }
  }, [isVisible, partnerId]);

  // partnerId가 바뀔 때마다 데이터 초기화
  useEffect(() => {
    setProfileData(null);
    setFavorabilityScore(null);
    setError(null);
  }, [partnerId]);

  const fetchProfileData = async () => {
    if (!partnerId) {
      console.log('partnerId가 없습니다:', partnerId);
      return;
    }

    console.log('프로필 조회 시작:', { partnerId, userType, partnerNickname });

    try {
      setLoading(true);
      setError(null);

      // 현재 사용자가 광고주이면 상대방은 인플루언서
      if (userType === 'advertiser') {
        console.log('인플루언서 프로필 조회 중:', partnerId);
        const profileData = await getInfluencerProfile(partnerId);
        console.log('조회된 프로필 데이터:', profileData);
        setProfileData(profileData);

        // 호감도 점수 가져오기
        try {
          console.log('호감도 점수 조회 중:', partnerId);
          const insightResponse = await getDailyAccountInsight(partnerId);
          console.log('조회된 인사이트 데이터:', insightResponse);

          if (insightResponse.status === 'SUCCESS' && insightResponse.data.length > 0) {
            // 여러 플랫폼이 있을 경우 평균 likeScore 계산
            const totalScore = insightResponse.data.reduce((sum: number, account: any) => sum + (account.likeScore || 0), 0);
            const averageScore = Math.round(totalScore / insightResponse.data.length);
            setFavorabilityScore(averageScore);
          }
        } catch (insightError) {
          console.log('호감도 점수 조회 실패:', insightError);
          // 호감도 점수 조회 실패는 전체 에러로 처리하지 않음
        }
      } else {
        console.log('현재 사용자가 인플루언서이므로 API 호출하지 않음');
      }
      // 현재 사용자가 인플루언서이면 상대방은 광고주 (아직 API 없음)
    } catch (err) {
      setError('프로필 정보를 불러올 수 없습니다.');
      console.error('Failed to fetch profile data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!isVisible) return null;

  return (
    <div className="profile-hover-card">
      {loading ? (
        <div className="profile-loading">프로필 로딩 중...</div>
      ) : error ? (
        <div className="profile-error">{error}</div>
      ) : profileData ? (
        <div className="profile-content">
          <div className="profile-header">
            <div className="profile-avatar">
              {(profileData?.influencerProfileImageUrl || partnerProfileImage) ? (
                <img
                  src={profileData?.influencerProfileImageUrl || partnerProfileImage}
                  alt={profileData?.nickname || partnerNickname}
                />
              ) : (
                <div className="default-avatar">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                  </svg>
                </div>
              )}
            </div>
            <div className="profile-basic-info">
              <h3 className="profile-name">
                {profileData ? profileData.nickname : partnerNickname}
              </h3>
              <span className="profile-type">
                {userType === 'advertiser' ? '인플루언서' : '광고주'}
              </span>
            </div>
          </div>

          {/* 한줄소개는 별도로 */}
          {profileData && (
            <div className="profile-bio">
              {profileData.bio || '소개가 없습니다.'}
            </div>
          )}

          {/* 각 정보를 독립적으로 배치 */}
          {profileData && (
            <>
              <div className="info-item">
                <span className="label">이메일</span>
                <span className="value">{profileData.email}</span>
              </div>
              <div className="info-item">
                <span className="label">성별</span>
                <span className="value">{profileData.gender === 'MALE' ? '남성' : '여성'}</span>
              </div>
              <div className="info-item">
                <span className="label">생년월일</span>
                <span className="value">{profileData.birthday}</span>
              </div>
            </>
          )}

          {/* 호감도 점수를 오른쪽에 독립적으로 배치 */}
          {favorabilityScore !== null && (
            <div className="profile-chart">
              <div className="chart-title">호감도</div>
              <CircularProgress
                score={favorabilityScore}
                size={130}
                strokeWidth={10}
                label=""
              />
              <div className="chart-description">
                {favorabilityScore >= 80 ? '매우 높음' :
                 favorabilityScore >= 60 ? '높음' :
                 favorabilityScore >= 40 ? '보통' : '낮음'}
              </div>
              <div className="chart-subtitle">AI 분석 결과</div>
            </div>
          )}
        </div>
      ) : (
        <div className="profile-fallback">
          <div className="profile-header">
            <div className="profile-avatar">
              {partnerProfileImage ? (
                <img src={partnerProfileImage} alt={partnerNickname} />
              ) : (
                <div className="default-avatar">
                  <svg width="40" height="40" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                  </svg>
                </div>
              )}
            </div>
            <div className="profile-basic-info">
              <h3 className="profile-name">{partnerNickname}</h3>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileHoverCard;