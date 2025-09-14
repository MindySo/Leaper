import React, { useState } from "react";
import { Input, Textarea, Button } from "../common";
// 공통 index로 re-export 하지 않았다면 다음처럼 직접 경로로 import 하세요.
// import FileUpload from "../common/FileUpload";
import FileUpload from "../common/FileUpload";
import type { SignupData } from "./AdvertiserSignup";

const SignupStepCompany: React.FC<{
  defaults: SignupData;
  onPrev: () => void;
  onSubmit: (partial: Partial<SignupData>) => void;
}> = ({ defaults, onPrev, onSubmit }) => { 
  const [brandName, setBrandName] = useState(defaults.brandName);
  const [companyDesc, setCompanyDesc] = useState(defaults.companyDesc);
  const [bizNumber, setBizNumber] = useState(defaults.bizNumber);
  const [ceoName, setCeoName] = useState(defaults.ceoName);
  const [companyEmail, setCompanyEmail] = useState(defaults.companyEmail);
  const [logoFile, setLogoFile] = useState<File | null>(defaults.logoFile);

  const canSubmit =
    brandName.trim() &&
    companyDesc.trim() &&
    bizNumber.trim() &&
    ceoName.trim() &&
    companyEmail.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({ brandName, companyDesc, bizNumber, ceoName, companyEmail, logoFile });
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      {/* 회사 로고 업로드 */}
      <FileUpload
        label="*회사로고등록"
        required
        accept="image/*"
        placeholder="첨부할 파일 이미지 등을 끌어다 놓으세요."
        onFileSelect={(file) => setLogoFile(file)}
        className="mb-16"
      />

      <label className="label">*브랜드명</label>
      <Input
        placeholder="브랜드명을 입력해주세요."
        value={brandName}
        onChange={(e) => setBrandName(e.target.value)}
        required
      />

      <label className="label">*회사소개</label>
      <Textarea
        placeholder="회사에 대해서 소개글을 입력해주세요."
        value={companyDesc}
        onChange={(e) => setCompanyDesc(e.target.value)}
        rows={4}
        required
      />

      <label className="label">*사업자 등록 번호</label>
      <Input
        placeholder="사업자 등록 번호를 입력해주세요."
        value={bizNumber}
        onChange={(e) => setBizNumber(e.target.value)}
        required
      />

      <label className="label">*대표자 성명</label>
      <Input
        placeholder="대표자 성명을 입력해주세요."
        value={ceoName}
        onChange={(e) => setCeoName(e.target.value)}
        required
      />

      <label className="label">*기업이메일</label>
      <Input
        placeholder="기업이메일을 입력해주세요."
        value={companyEmail}
        onChange={(e) => setCompanyEmail(e.target.value)}
        required
      />

      <div className="row between" style={{ marginTop: 16 }}>
        <Button type="button" variant="outline" onClick={onPrev}>
          이전
        </Button>
        <Button type="submit" className="submit" disabled={!canSubmit}>
          회원가입
        </Button>
      </div>
    </form>
  );
};

export default SignupStepCompany;