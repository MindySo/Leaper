import React, { useState } from "react";
import { Input, Textarea, Button } from "../common";
import FileUpload from "../common/FileUpload";
import type { AdvertiserSignupBody } from "../../types/advertiser/auth";

const SignupStepCompany: React.FC<{
  defaults: Partial<AdvertiserSignupBody>;
  onSubmit: (partial: Partial<AdvertiserSignupBody>) => void;
}> = ({ defaults, onSubmit }) => {
  const [brandName, setBrandName] = useState(defaults.brandName ?? "");
  const [bio, setBio] = useState(defaults.bio ?? "");
  const [businessRegNo, setBusinessRegNo] = useState(defaults.businessRegNo ?? "");
  const [representativeName, setRepresentativeName] = useState(defaults.representativeName ?? "");
  const [companyEmail, setCompanyEmail] = useState(defaults.companyEmail ?? "");
  const [companyProfileImage, setCompanyProfileImage] = useState<File | null>(defaults.companyProfileImage ?? null);
  const [openingDate, setOpeningDate] = useState(defaults.openingDate ?? "");

  const canSubmit =
    brandName.trim() &&
    bio.trim() &&
    businessRegNo.trim() &&
    representativeName.trim() &&
    companyEmail.trim() &&
    companyProfileImage &&
    openingDate.trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onSubmit({
      brandName,
      bio,
      businessRegNo,
      representativeName,
      companyEmail,
      companyProfileImage,
      openingDate,
    });
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <FileUpload
        label="*회사 프로필 이미지 등록"
        required
        accept="image/*"
        placeholder="첨부할 파일 이미지 등을 끌어다 놓으세요."
        onFileSelect={(file) => setCompanyProfileImage(file)}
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
        rows={4}
        value={bio}
        onChange={(e) => setBio(e.target.value)}
        required
      />

      <label className="label">*사업자 등록 번호</label>
      <Input
        placeholder="사업자 등록 번호를 입력해주세요."
        value={businessRegNo}
        onChange={(e) => setBusinessRegNo(e.target.value)}
        required
      />

      <label className="label">*대표자 성명</label>
      <Input
        placeholder="대표자 성명을 입력해주세요."
        value={representativeName}
        onChange={(e) => setRepresentativeName(e.target.value)}
        required
      />

      <label className="label">*기업이메일</label>
      <Input
        placeholder="기업이메일을 입력해주세요."
        value={companyEmail}
        onChange={(e) => setCompanyEmail(e.target.value)}
        required
      />

      <label className="label">*개업일자</label>
      <Input
        type="date"
        placeholder="개업일자를 입력해주세요."
        value={openingDate}
        onChange={(e) => setOpeningDate(e.target.value)}
        required
      />

      <div className="row between" style={{ marginTop: 16 }}>
        <Button type="submit" className="submit" disabled={!canSubmit}>다음</Button>
      </div>
    </form>
  );
};

export default SignupStepCompany;