import React, { useState } from "react";
import "../../../styles/features/Advertiser/AdvertiserLogin.css";
import SignupStepCompany from "./SignupStepCompany";
import SignupStepAccount from "./SignupStepAccount";
import { useAdvertiserAuth } from "../../../hooks/auth/advertiser";
import { useNavigate } from "react-router-dom";
import type { AdvertiserSignupBody } from "../../../types/auth";

type Step = "company" | "account";

const initialData: AdvertiserSignupBody = {
  loginId: "",
  password: "",
  brandName: "",
  bio: "",
  businessRegNo: "",
  representativeName: "",
  openingDate: "",
  companyProfileImage: null,
};

const AdvertiserSignup: React.FC = () => {
  const [step, setStep] = useState<Step>("company");
  const [data, setData] = useState<AdvertiserSignupBody>(initialData);
  const { signup, loading, error } = useAdvertiserAuth();
  const navigate = useNavigate();

  const goAccount = (partial: Partial<AdvertiserSignupBody>) => {
    setData(prev => ({ ...prev, ...partial }));
    setStep("account");
  };

  const finish = async (partial: Partial<AdvertiserSignupBody>) => {
    const merged = { ...data, ...partial };
    
    try {
      // Hook에서 모든 회원가입 후 처리 완료 (토큰 저장, 내 정보 조회, 헤더 설정)
      await signup(merged);
      navigate("/advertiser/login");
    } catch (err) {
      // 에러는 Hook에서 이미 처리됨 (error state로 관리)
    }
  };


  const Promo = () => (
    <div className="promotional-section fade" key={step}>
      <div className="promotional-content">
        <div className="rocket-container">
          <div className="rocket">{step === "company" ? "🎯" : "🔐"}</div>
        </div>
        <div className="promotional-text">
          {step === "company" ? (
            <>
              <h2>회사에 대해서 자세히 작성할 수록</h2>
              <h2>
                <span className="leaper-text">인플루언서와의</span> 매칭률이 높아져요
              </h2>
            </>
          ) : (
            <>
              <h2>계정 정보를 안전하게 설정하고</h2>
              <h2>
                <span className="leaper-text">LEAPER</span> 시작해보세요
              </h2>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="adv-login">

      <Promo />

      <div className="form-section">
        <div className="form-container">
          <h1 className="card-title">회원정보</h1>
          <p className="card-sub">회원정보를 입력해주세요.</p>

          {step === "company" ? (
            <SignupStepCompany defaults={data} onSubmit={goAccount} />
          ) : (
            <SignupStepAccount
              defaultLoginId={data.loginId}
              onNext={(partial) => finish(partial)}
              loading={loading}
              error={error}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default AdvertiserSignup;