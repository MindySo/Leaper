import React, { useState } from 'react';
import { Input, Textarea, Button, FileUpload } from '../common';
import './InfluencerSignup.css';

interface FormData {
  profileImage: File | null;
  nickname: string;
  introduction: string;
  birthDate: string;
  gender: 'male' | 'female' | '';
}

const InfluencerSignup = () => {
  const [formData, setFormData] = useState<FormData>({
    profileImage: null,
    nickname: '',
    introduction: '',
    birthDate: '',
    gender: ''
  });

  const handleInputChange = (field: keyof FormData, value: string | File | null) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted:', formData);
    // TODO: API 호출로 데이터 전송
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
            {/* Profile Image Upload */}
            <FileUpload
              label="대표이미지 등록"
              required={true}
              accept="image/*"
              onFileSelect={(file) => handleInputChange('profileImage', file)}
              placeholder="첨부할 파일 이미지 등을 끌어다 놓으세요."
            />

            {/* Nickname */}
            <Input
              type="text"
              label="닉네임"
              value={formData.nickname}
              onChange={(e) => handleInputChange('nickname', e.target.value)}
              placeholder="Leaper 서비스에서 사용할 닉네임을 입력해주세요"
              required={true}
            />

            {/* Introduction */}
            <Textarea
              label="한줄 소개"
              value={formData.introduction}
              onChange={(e) => handleInputChange('introduction', e.target.value)}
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
                  className={`gender-button ${formData.gender === 'male' ? 'selected' : ''}`}
                  onClick={() => handleInputChange('gender', 'male')}
                >
                  남자
                </button>
                <button
                  type="button"
                  className={`gender-button ${formData.gender === 'female' ? 'selected' : ''}`}
                  onClick={() => handleInputChange('gender', 'female')}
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
            >
              회원가입하기
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default InfluencerSignup;
