import React, { useState } from 'react';
import InfluencerSignup from '../components/influencerauth/InfluencerSignup';
import ChannelConnectModal from '../components/influencerauth/ChannelConnectModal';

const InfluencerSignupPage = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [userName, setUserName] = useState('');

  const handleSignupSuccess = (nickname: string) => {
    setUserName(nickname);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    // TODO: 메인 페이지로 이동하거나 다음 단계로 진행
  };

  return (
    <>
      {!isModalOpen && (
        <InfluencerSignup onSignupSuccess={handleSignupSuccess} />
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
