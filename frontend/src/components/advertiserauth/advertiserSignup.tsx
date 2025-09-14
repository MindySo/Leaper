import React, { useState } from "react";
import "../../styles/features/Advertiser/AdvertiserLogin.css";
import SignupStepCompany from "./SignupStepCompany";
import SignupStepAccount from "./SignupStepAccount";
import type { AdvertiserSignupBody } from "../../types/advertiser/auth";

type Step = "company" | "account";

const initialData: AdvertiserSignupBody = {
  loginId: "",
  password: "",
  brandName: "",
  bio: "",
  businessRegNo: "",
  representativeName: "",
  companyEmail: "",
  openingDate: "",
  companyProfileImage: null,
};

const AdvertiserSignup: React.FC = () => {
  const [step, setStep] = useState<Step>("company");
  const [data, setData] = useState<AdvertiserSignupBody>(initialData);

  const goAccount = (partial: Partial<AdvertiserSignupBody>) => {
    setData(prev => ({ ...prev, ...partial }));
    setStep("account");
  };

  const finish = (partial: Partial<AdvertiserSignupBody>) => {
    const merged = { ...data, ...partial };
    console.log("회원가입 최종 데이터:", merged);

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
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default AdvertiserSignup;