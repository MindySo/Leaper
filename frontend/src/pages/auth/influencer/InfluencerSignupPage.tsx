import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import InfluencerSignup from '../../../components/auth/influencer/InfluencerSignup';
import ChannelConnectModal from '../../../components/auth/influencer/ChannelConnectModal';

const InfluencerSignupPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userName, setUserName] = useState('');
  
  // URL에서 registrationToken 가져오기
  const registrationToken = searchParams.get('registrationToken');

  const handleSignupSuccess = (nickname: string) => {
    setUserName(nickname);
    setIsModalOpen(true);
  };


  const handleCloseModal = () => {
    setIsModalOpen(false);
    // Dashboard로 이동 (모달에서 이미 사용자 정보 새로고침 완료)
    navigate('/dashboard', { replace: true });
  };

  return (
    <>
      {!isModalOpen && (
        <InfluencerSignup 
          onSignupSuccess={handleSignupSuccess}
          registrationToken={registrationToken}
        />
      )}
      <ChannelConnectModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        userName={userName}
      />
    </>
  );
};

export default InfluencerSignupPage;
