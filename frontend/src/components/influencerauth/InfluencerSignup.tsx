import React, { useState } from 'react';
import { Input, Textarea, Button, FileUpload } from '../common';
import { useAuth } from '../../hooks';
import type { InfluencerSignupFormData, InfluencerSignupRequest } from '../../types';
import '../../styles/features/InfluencerSignup.css';

interface InfluencerSignupProps {
  onSignupSuccess?: (nickname: string) => void;
}

const InfluencerSignup = ({ onSignupSuccess }: InfluencerSignupProps) => {
  const [formData, setFormData] = useState<InfluencerSignupFormData>({
    profileImage: null,
    nickname: '',
    bio: '',
    birthDate: '',
    gender: '',
    providerTypeId: 'Google',
    providerMemberId: '123456789'
  });

  const { 
    signup, 
    checkNickname,
    isLoading, 
    error, 
    success, 
    clearMessages, 
    setError,
    // 닉네임 중복 확인 관련
    isCheckingNickname,
    nicknameError,
    isNicknameAvailable,
  } = useAuth();

  const handleInputChange = (field: keyof InfluencerSignupFormData, value: string | File | null) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // 에러 메시지 초기화
    if (error) clearMessages();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // 임시로 유효성 검사 간소화 (테스트용)
    if (!formData.nickname.trim()) {
      setError('닉네임만 입력해주세요.');
      return;
    }

    const signupData: InfluencerSignupRequest = {
      profileImage: formData.profileImage || new File([''], 'dummy.jpg', { type: 'image/jpeg' }),
      nickname: formData.nickname.trim(),
      bio: formData.bio.trim() || '테스트 소개',
      birthDate: formData.birthDate || '1990-01-01',
      gender: (formData.gender as 'MALE' | 'FEMALE') || 'MALE',
      providerTypeId: formData.providerTypeId,
      providerMemberId: formData.providerMemberId
    };

    const isSuccess = await signup(signupData);

    // 성공 시 폼 초기화 및 콜백 호출
    if (isSuccess) {
      setFormData({
        profileImage: null,
        nickname: '',
        bio: '',
        birthDate: '',
        gender: '',
        providerTypeId: 'Google',
        providerMemberId: '123456789'
      });
      
      // 부모 컴포넌트에 성공 알림
      if (onSignupSuccess) {
        onSignupSuccess(formData.nickname);
      }
    }
  };

  return (
    <div className="influencer-signup">
      {/* Left Section - Promotional */}
      <div className="promotional-section">
        <div className="promotional-content">
          <div className="rocket-container">
            <div className="rocket">🚀</div>
          </div>
          <div className="promotional-text">
            <h2>인플루언서로 도약하는 모든 크리에이터를</h2>
            <h2>위한 성장 플랫폼, <span className="leaper-text">LEAPER</span></h2>
          </div>
        </div>
      </div>

      {/* Right Section - Form */}
      <div className="form-section">
        <div className="form-container">
          <h1 className="form-title">회원정보</h1>
          <p className="form-subtitle">회원정보를 입력해주세요.</p>
          
          <form onSubmit={handleSubmit} className="signup-form">
            {/* 에러 메시지 */}
            {error && (
              <div className="error-message">
                {error}
              </div>
            )}
            
            {/* 성공 메시지 */}
            {success && (
              <div className="success-message">
                {success}
              </div>
            )}
            
            {/* Profile Image Upload */}
            <FileUpload
              label="대표이미지 등록"
              required={true}
              accept="image/*"
              onFileSelect={(file) => handleInputChange('profileImage', file)}
              placeholder="첨부할 파일 이미지 등을 끌어다 놓으세요."
            />

            {/* Nickname */}
            <div className="form-group">
              <label className="form-label">*닉네임</label>
              <div className="nickname-input-group">
                <Input
                  type="text"
                  value={formData.nickname}
                  onChange={(e) => handleInputChange('nickname', e.target.value)}
                  placeholder="Leaper 서비스에서 사용할 닉네임을 입력해주세요"
                  required={true}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="small"
                  onClick={() => checkNickname(formData.nickname)}
                  disabled={!formData.nickname.trim() || isCheckingNickname}
                  className="check-nickname-button"
                >
                  {isCheckingNickname ? '확인중...' : '중복확인'}
                </Button>
              </div>
              {nicknameError && (
                <div className="error-text">{nicknameError}</div>
              )}
              {isNicknameAvailable === true && (
                <div className="success-text">사용 가능한 닉네임입니다.</div>
              )}
            </div>

            {/* Bio */}
            <Textarea
              label="한줄 소개"
              value={formData.bio}
              onChange={(e) => handleInputChange('bio', e.target.value)}
              placeholder="자세하게 작성될수록 좋아용"
              rows={3}
              required={true}
            />

            {/* Birth Date */}
            <Input
              type="date"
              label="생년월일"
              value={formData.birthDate}
              onChange={(e) => handleInputChange('birthDate', e.target.value)}
              required={true}
              min="1920-01-01"
              max={new Date().toISOString().split('T')[0]}
            />

            {/* Gender */}
            <div className="form-group">
              <label className="form-label">*성별</label>
              <div className="gender-buttons">
                <button
                  type="button"
                  className={`gender-button ${formData.gender === 'MALE' ? 'selected' : ''}`}
                  onClick={() => handleInputChange('gender', 'MALE')}
                >
                  남자
                </button>
                <button
                  type="button"
                  className={`gender-button ${formData.gender === 'FEMALE' ? 'selected' : ''}`}
                  onClick={() => handleInputChange('gender', 'FEMALE')}
                >
                  여자
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="large"
              className="submit-button"
              disabled={isLoading}
            >
              {isLoading ? '처리 중...' : '회원가입하기'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default InfluencerSignup;
