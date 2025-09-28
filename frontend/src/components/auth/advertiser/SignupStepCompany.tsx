import React, { useState } from "react";
import { Input, Textarea, Button } from "../../common";
import FileUpload from "../../common/FileUpload";
import type { AdvertiserSignupBody } from "../../../types/auth";
import { validateBusiness } from "../../../api/auth/advertiser/advertiser";

type Errors = Partial<
  Record<
    | "brandName"
    | "bio"
    | "businessRegNo"
    | "representativeName"
    | "openingDate"
    | "businessValidation",
    string
  >
>;

const onlyDigits = (v: string) => v.replace(/\D/g, "");

const SignupStepCompany: React.FC<{
  defaults: Partial<AdvertiserSignupBody>;
  onSubmit: (partial: Partial<AdvertiserSignupBody>) => void;
}> = ({ defaults, onSubmit }) => {
  const [brandName, setBrandName] = useState(defaults.brandName ?? "");
  const [bio, setBio] = useState(defaults.bio ?? "");
  const [businessRegNo, setBusinessRegNo] = useState(
    onlyDigits(defaults.businessRegNo ?? "").slice(0, 10)
  );
  const [representativeName, setRepresentativeName] = useState(
    defaults.representativeName ?? ""
  );
  const [companyProfileImage, setCompanyProfileImage] = useState<File | null>(
    defaults.companyProfileImage ?? null
  );
  const [openingDate, setOpeningDate] = useState(defaults.openingDate ?? "");

  const [errors, setErrors] = useState<Errors>({});
  const [validating, setValidating] = useState(false);
  const [validated, setValidated] = useState<null | "success" | "fail">(null);
  const [validateMsg, setValidateMsg] = useState<string>("");

  const canSubmit =
    brandName.trim() &&
    bio.trim() &&
    businessRegNo.length === 10 &&
    representativeName.trim() &&
    openingDate.trim() &&
    validated === "success";

  const headerRowStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 8,
  };
  const errOnRight: React.CSSProperties = {
    fontSize: 13,
    whiteSpace: "nowrap",
  };
  const belowMsg: React.CSSProperties = { marginTop: 4, marginBottom: 0 };

  const runValidateBusiness = async () => {
    const newErrors: Errors = {};
    if (businessRegNo.length !== 10)
      newErrors.businessRegNo = "사업자 등록번호는 총 10자리여야 합니다.";
    if (!representativeName.trim())
      newErrors.representativeName = "대표자 성명을 입력하세요.";
    if (!openingDate.trim())
      newErrors.openingDate = "개업일자를 선택하세요.";

    setErrors((prev) => ({ ...prev, ...newErrors }));
    if (Object.keys(newErrors).length > 0) {
      setValidated(null);
      setValidateMsg("입력값을 확인해주세요.");
      return;
    }

    setValidating(true);
    setValidateMsg("");
    setValidated(null);

    try {
      const resp = await validateBusiness({
        businessRegNo,
        representativeName: representativeName.trim(),
        openingDate,
      });
      if (resp.status === "SUCCESS") {
        setValidated("success");
        setValidateMsg("사업자 정보 검증이 완료되었습니다.");
        setErrors((prev) => ({ ...prev, businessValidation: undefined }));
      } else {
        setValidated("fail");
        setValidateMsg("사업자 정보 검증에 실패했습니다.");
        setErrors((prev) => ({ ...prev, businessValidation: "검증 실패" }));
      }
    } catch (err: any) {
      setValidated("fail");
      setValidateMsg(err?.message || "사업자 검증 중 오류가 발생했습니다.");
      setErrors((prev) => ({ ...prev, businessValidation: "검증 실패" }));
    } finally {
      setValidating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Errors = {};
    if (!brandName.trim()) newErrors.brandName = "브랜드명을 입력하세요.";
    if (!bio.trim()) newErrors.bio = "회사 소개를 입력하세요.";
    if (businessRegNo.length !== 10)
      newErrors.businessRegNo = "사업자 등록번호는 총 10자리여야 합니다.";
    if (!representativeName.trim())
      newErrors.representativeName = "대표자 성명을 입력하세요.";
    if (!openingDate.trim())
      newErrors.openingDate = "개업일자를 선택하세요.";
    if (validated !== "success")
      newErrors.businessValidation = "사업자 정보 검증을 완료하세요.";

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    onSubmit({
      brandName: brandName.trim(),
      bio: bio.trim(),
      businessRegNo,
      representativeName: representativeName.trim(),
      companyProfileImage,
      openingDate,
    });
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      {/* 회사 프로필 이미지 */}
      <div className="form-group">
        <label className="form-label">회사 프로필 이미지 등록 (선택)</label>
        <FileUpload
          label=""
          accept="image/*"
          placeholder="첨부할 파일 이미지 등을 끌어다 놓으세요."
          onFileSelect={(file) => setCompanyProfileImage(file)}
        />
      </div>

      {/* 브랜드명 (라벨 오른쪽 에러) */}
      <div className="form-group">
        <div style={headerRowStyle}>
          <label className="form-label" style={{ margin: 0 }}>
            *브랜드명
          </label>
          {errors.brandName && (
            <span className="error-text" style={errOnRight}>
              {errors.brandName}
            </span>
          )}
        </div>
        <Input
          placeholder="브랜드명을 입력해주세요."
          value={brandName}
          onChange={(e) => setBrandName(e.target.value)}
        />
      </div>

      {/* 회사소개 (라벨 오른쪽 에러) */}
      <div className="form-group">
        <div style={headerRowStyle}>
          <label className="form-label" style={{ margin: 0 }}>
            *회사소개
          </label>
          {errors.bio && (
            <span className="error-text" style={errOnRight}>
              {errors.bio}
            </span>
          )}
        </div>
        <Textarea
          placeholder="회사에 대해서 소개글을 입력해주세요."
          rows={4}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
        />
      </div>

      {/* 사업자 등록번호 (라벨 오른쪽 에러) */}
      <div className="form-group">
        <div style={headerRowStyle}>
          <label className="form-label" style={{ margin: 0 }}>
            *사업자 등록 번호 (숫자 10자리)
          </label>
          {errors.businessRegNo && (
            <span className="error-text" style={errOnRight}>
              {errors.businessRegNo}
            </span>
          )}
        </div>
        <Input
          placeholder="숫자 10자리를 입력해주세요."
          value={businessRegNo}
          onChange={(e) =>
            setBusinessRegNo(onlyDigits(e.target.value).slice(0, 10))
          }
        />
      </div>

      {/* 대표자 성명 (라벨 오른쪽 에러) */}
      <div className="form-group">
        <div style={headerRowStyle}>
          <label className="form-label" style={{ margin: 0 }}>
            *대표자 성명
          </label>
          {errors.representativeName && (
            <span className="error-text" style={errOnRight}>
              {errors.representativeName}
            </span>
          )}
        </div>
        <Input
          placeholder="대표자 성명을 입력해주세요."
          value={representativeName}
          onChange={(e) => setRepresentativeName(e.target.value)}
        />
      </div>

      {/* 개업일자 (라벨 오른쪽 에러/검증요구) + 검증 버튼 */}
      <div className="form-group">
        <div style={headerRowStyle}>
          <label className="form-label" style={{ margin: 0 }}>
            *개업일자
          </label>
          {(errors.openingDate || errors.businessValidation) && (
            <span className="error-text" style={errOnRight}>
              {errors.openingDate || errors.businessValidation}
            </span>
          )}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <input
            className="input"
            type="date"
            value={openingDate}
            onChange={(e) => setOpeningDate(e.target.value)}
            style={{
              width: 180,
              height: 40,
              padding: "8px 12px",
            }}
          />
          {/* 버튼 축소 래퍼 */}
          <div
            style={{
              flexShrink: 0,
              transform: "scale(0.88)",
              transformOrigin: "right center",
            }}
          >
            <Button
              type="button"
              onClick={runValidateBusiness}
              disabled={validating}
            >
              사업자 정보 검증
            </Button>
          </div>
        </div>

        {/* 검증 결과 안내 */}
        {validated === "success" && (
          <p className="success-text" style={belowMsg}>
            {validateMsg}
          </p>
        )}
        {validated === "fail" && (
          <p className="error-text" style={belowMsg}>
            {validateMsg}
          </p>
        )}
        {validated === null && validateMsg && (
          <p style={belowMsg}>{validateMsg}</p>
        )}
      </div>

      <div className="row between" style={{ marginTop: 16 }}>
        <Button type="submit" className="submit" disabled={!canSubmit}>
          다음
        </Button>
      </div>
    </form>
  );
};

export default SignupStepCompany;
