import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import InfluencerDetailModal from './InfluencerDetailModal';
import '../../styles/features/Advertiser/InfluencerCard.css';

export type Platform = 'INSTAGRAM' | 'YOUTUBE' | 'NAVER_BLOG';

export interface PlatformAccount {
  platformAccountId: number;
  platformTypeId: Platform;
  accountProfileImageUrl: string;
  accountNickname: string;
  accountURL: string;
  totalFollowers: number;
  categoryName: string;
}

export interface InfluencerCardProps {
  influencerId: number;
  influencerProfileImageUrl: string;
  nickname: string;
  platformAccounts: PlatformAccount[];
  onConnect?: (influencerId: number, nickname: string) => void;
}

const PlatformIcon = ({ platform }: { platform: Platform }) => {
  const icons = {
    INSTAGRAM: (
      <div className="platform-icon instagram-icon">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
        </svg>
      </div>
    ),
    NAVER_BLOG: (
      <div className="platform-icon naver-icon">
        <span className="naver-text">N</span>
      </div>
    ),
    YOUTUBE: (
      <div className="platform-icon youtube-icon">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
        </svg>
      </div>
    )
  };

  return icons[platform] || null;
};

const InfluencerCard: React.FC<InfluencerCardProps> = ({
  influencerId,
  influencerProfileImageUrl,
  nickname,
  platformAccounts,
  onConnect
}) => {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);

  console.log('InfluencerCard props:', {
    influencerId,
    nickname,
    influencerProfileImageUrl,
    platformAccounts: platformAccounts.length
  });

  const getAccountByPlatform = (platformType: Platform) => {
    return platformAccounts.find(account => account.platformTypeId === platformType);
  };

  const handleConnect = () => {
    // 연결 콜백이 있으면 실행
    onConnect?.(influencerId, nickname);

    // 채팅 페이지로 이동하면서 인플루언서 정보 전달
    navigate('/advertiser/chat', {
      state: {
        partnerId: influencerId,
        partnerNickname: nickname,
        partnerProfileImage: influencerProfileImageUrl
      }
    });
  };

  const handleCardClick = () => {
    setIsModalOpen(true);
  };

  return (
    <>
      <div className="ic-card" onClick={handleCardClick} style={{ cursor: 'pointer' }}>
      <div className="ic-left">
        <div className="ic-avatar-container">
          {influencerProfileImageUrl ? (
            <img
              src={influencerProfileImageUrl}
              alt={nickname || '인플루언서'}
              className="ic-avatar"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const fallback = target.nextSibling as HTMLDivElement;
                if (fallback) fallback.style.display = 'flex';
              }}
            />
          ) : null}
          <div
            className="ic-avatar ic-avatar-fallback"
            style={{ display: influencerProfileImageUrl ? 'none' : 'flex' }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
            </svg>
          </div>
        </div>
        <div className="ic-info">
          <h4 className="ic-displayName">{nickname || '닉네임 없음'}</h4>
        </div>
      </div>

      {/* 인스타그램 칸 */}
      {(() => {
        const account = getAccountByPlatform('INSTAGRAM');
        return account ? (
          <div className="ic-platform-section ic-platform-instagram">
            <div className="ic-platform">
              <PlatformIcon platform="INSTAGRAM" />
              <div className="ic-platform-info">
                <div className="ic-platform-header">
                  <span className="ic-account-name">{account.accountNickname}</span>
                  <span className="ic-category">{account.categoryName}</span>
                </div>
                <div className="ic-platform-stats">
                  <span className="ic-followers">팔로워 {account.totalFollowers}</span>
                </div>
              </div>
            </div>
          </div>
        ) : null;
      })()}

      {/* 유튜브 칸 */}
      {(() => {
        const account = getAccountByPlatform('YOUTUBE');
        return account ? (
          <div className="ic-platform-section ic-platform-youtube">
            <div className="ic-platform">
              <PlatformIcon platform="YOUTUBE" />
              <div className="ic-platform-info">
                <div className="ic-platform-header">
                  <span className="ic-account-name">{account.accountNickname}</span>
                  <span className="ic-category">{account.categoryName}</span>
                </div>
                <div className="ic-platform-stats">
                  <span className="ic-followers">팔로워 {account.totalFollowers}</span>
                </div>
              </div>
            </div>
          </div>
        ) : null;
      })()}

        <button
          className="ic-connect"
          onClick={(e) => {
            e.stopPropagation();
            handleConnect();
          }}
        >
          채팅
        </button>
      </div>

      <InfluencerDetailModal
        influencerId={influencerId}
        nickname={nickname}
        profileImage={influencerProfileImageUrl}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
};

export default InfluencerCard;