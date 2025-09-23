import { useState } from 'react';
import { Button } from '../../common';
import { useChannelConnect } from '../../../hooks/auth';
import { useUserInfo } from '../../../hooks/useUserInfo';
import { CATEGORIES, type CategoryId } from '../../../types/category';
import '../../../styles/features/ChannelConnectModal.css';

interface ChannelConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName?: string;
}

const ChannelConnectModal = ({
  isOpen,
  onClose,
  userName = '00'
}: ChannelConnectModalProps) => {
  const {
    connectChannelHandler,
    registerChannels,
    deleteChannelHandler,
    isLoading,
    error,
    connectedChannels
  } = useChannelConnect();

  const { platformAccounts, fetchUserInfo } = useUserInfo();

  // 카테고리 선택 상태 관리
  const [selectedCategories, setSelectedCategories] = useState<{[key: string]: CategoryId}>({});

  // 이미 연결된 플랫폼 확인 함수
  const isPlatformConnected = (platformType: string) => {
    return platformAccounts.some(account => account.platformTypeId === platformType);
  };


  if (!isOpen) return null;


  const handleChannelConnect = async (platform: string) => {
    console.log(`${platform} 계정 연결하기`);
    
    const success = await connectChannelHandler(platform);
    
    if (success) {
      console.log(`${platform} 채널 연결 성공`);
    } else {
      console.log('채널 연결 실패');
    }
  };

  const handleChannelDelete = async (platformType: string) => {
    const account = platformAccounts.find(acc => acc.platformTypeId === platformType);
    if (!account) {
      console.log('해제할 계정을 찾을 수 없습니다.');
      return;
    }

    const confirmed = window.confirm(`${platformType} 계정을 해제하시겠습니까?`);
    if (!confirmed) return;

    const success = await deleteChannelHandler(account.platformAccountId);
    
    if (success) {
      console.log(`${platformType} 계정 해제 성공`);
      // 사용자 정보 새로고침
      window.location.reload(); // 간단한 새로고침
    } else {
      console.log('계정 해제 실패');
    }
  };

  const handleCategorySelect = (platformTypeId: string, categoryId: CategoryId) => {
    setSelectedCategories(prev => ({
      ...prev,
      [platformTypeId]: categoryId
    }));
  };

  const handleStart = async () => {
    console.log('시작하기');
    
    // 연결된 채널 데이터가 있으면 서버에 등록
    if (Object.keys(connectedChannels).length > 0) {
      // 카테고리가 선택되지 않은 채널이 있는지 확인
      const missingCategories = [];
      Object.keys(connectedChannels).forEach(platformTypeId => {
        if (!selectedCategories[platformTypeId]) {
          missingCategories.push(platformTypeId);
        }
      });
      
      if (missingCategories.length > 0) {
        alert('모든 연결된 채널에 대해 카테고리를 선택해주세요.');
        return;
      }
      
      // 카테고리 정보를 포함한 채널 데이터 생성
      const channelsWithCategories = { ...connectedChannels };
      Object.keys(channelsWithCategories).forEach(platformTypeId => {
        const key = platformTypeId as keyof typeof channelsWithCategories;
        if (channelsWithCategories[key]) {
          channelsWithCategories[key] = channelsWithCategories[key]!.map((channel: any) => ({
            ...channel,
            categoryTypeId: selectedCategories[platformTypeId]
          }));
        }
      });
      
      console.log('서버에 등록할 채널 데이터:', channelsWithCategories);
      
      const success = await registerChannels(channelsWithCategories);
      
      if (!success) {
        alert('채널 등록 중 오류가 발생했습니다.');
        return;
      }
      
      // 계정 등록 성공 후 사용자 정보 새로고침
      console.log('계정 등록 완료, 사용자 정보 새로고침 중...');
      await fetchUserInfo(true); // 강제 새로고침
    }
    
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-section">
            <h2>안녕하세요 {userName}님</h2>
            <p>현재 운영하고 있는 채널들을 미리 연결해보아요</p>
          </div>
          <button className="modal-close-button" onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
          {error && (
            <div className="error-message" style={{ color: 'red', marginTop: '10px' }}>
              {error}
            </div>
          )}
        </div>

        <div style={{ padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* YouTube */}
          <div className="channel-item">
            <div className="channel-info">
              <div className="channel-logo youtube">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </div>
              <span className="channel-name">유튜브</span>
            </div>
            <div className="channel-actions">
              <Button
                variant="outline"
                size="small"
                onClick={() => isPlatformConnected('YOUTUBE') 
                  ? handleChannelDelete('YOUTUBE')
                  : handleChannelConnect('google-connect')
                }
                disabled={isLoading}
              >
                {isLoading ? '처리 중...' : 
                  isPlatformConnected('YOUTUBE')
                    ? '계정 해제하기'
                    : connectedChannels.YOUTUBE && connectedChannels.YOUTUBE.length > 0
                      ? `${connectedChannels.YOUTUBE[0].accountNickname} (연결됨)`
                      : '계정 연결하기'
                }
              </Button>
              {connectedChannels.YOUTUBE && connectedChannels.YOUTUBE.length > 0 && (
                <select
                  value={selectedCategories.YOUTUBE || ''}
                  onChange={(e) => handleCategorySelect('YOUTUBE', parseInt(e.target.value) as CategoryId)}
                  className="category-select"
                >
                  <option value="">카테고리 선택</option>
                  {CATEGORIES.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.emoji} {category.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Instagram */}
          <div className="channel-item">
            <div className="channel-info">
              <div className="channel-logo instagram">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
              </div>
              <span className="channel-name">인스타</span>
            </div>
            <div className="channel-actions">
              <Button
                variant="outline"
                size="small"
                onClick={() => isPlatformConnected('INSTAGRAM') 
                  ? handleChannelDelete('INSTAGRAM')
                  : handleChannelConnect('instagram-connect')
                }
                disabled={isLoading}
              >
                {isLoading ? '처리 중...' : 
                  isPlatformConnected('INSTAGRAM')
                    ? '계정 해제하기'
                    : connectedChannels.INSTAGRAM && connectedChannels.INSTAGRAM.length > 0
                      ? `${connectedChannels.INSTAGRAM[0].accountNickname} (연결됨)`
                      : '계정 연결하기'
                }
              </Button>
              {connectedChannels.INSTAGRAM && connectedChannels.INSTAGRAM.length > 0 && (
                <select
                  value={selectedCategories.INSTAGRAM || ''}
                  onChange={(e) => handleCategorySelect('INSTAGRAM', parseInt(e.target.value) as CategoryId)}
                  className="category-select"
                >
                  <option value="">카테고리 선택</option>
                  {CATEGORIES.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.emoji} {category.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Naver */}
          <div className="channel-item">
            <div className="channel-info">
              <div className="channel-logo naver">
                <span className="naver-n">N</span>
              </div>
              <span className="channel-name">네이버</span>
            </div>
            <div className="channel-actions">
              <Button
                variant="outline"
                size="small"
                onClick={() => isPlatformConnected('NAVER') 
                  ? handleChannelDelete('NAVER')
                  : handleChannelConnect('naver-connect')
                }
                disabled={isLoading}
              >
                {isLoading ? '처리 중...' : 
                  isPlatformConnected('NAVER')
                    ? '계정 해제하기'
                    : connectedChannels.NAVER && connectedChannels.NAVER.length > 0
                      ? `${connectedChannels.NAVER[0].accountNickname} (연결됨)`
                      : '계정 연결하기'
                }
              </Button>
              {connectedChannels.NAVER && connectedChannels.NAVER.length > 0 && (
                <select
                  value={selectedCategories.NAVER || ''}
                  onChange={(e) => handleCategorySelect('NAVER', parseInt(e.target.value) as CategoryId)}
                  className="category-select"
                >
                  <option value="">카테고리 선택</option>
                  {CATEGORIES.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.emoji} {category.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <Button
            variant="primary"
            size="large"
            onClick={handleStart}
            className="start-button"
          >
            시작하기
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ChannelConnectModal;
