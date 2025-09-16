import React, { useState } from "react";
import { Input, Button } from "../../common";

const emailRegex = /\S+@\S+\.\S+/;

const SignupStepAccount: React.FC<{
  defaultLoginId?: string;
  onNext: (partial: { loginId: string; password: string }) => void;
  loading?: boolean;
  error?: string | null;
}> = ({ defaultLoginId = "", onNext, loading = false, error }) => {
  const [loginId, setLoginId] = useState(defaultLoginId);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");

  const isLoginIdValid = !loginId || emailRegex.test(loginId);
  const isPwValid = !pw || pw.length >= 8;
  const isPwSame = !pw2 || pw === pw2;
  const canNext = emailRegex.test(loginId) && pw.length >= 8 && pw === pw2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canNext) return;
    onNext({ loginId, password: pw });
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      {error && <div className="error-banner">{error}</div>}
      
      <label className="label">아이디</label>
      <Input
        placeholder="아이디를 입력해주세요."
        value={loginId}
        onChange={(e) => setLoginId(e.target.value)}
        aria-invalid={loginId !== "" && !isLoginIdValid}
        required
      />
      {!isLoginIdValid && <span className="error-text">올바른 아이디 형식이 아닙니다.</span>}

      <label className="label">비밀번호</label>
      <Input
        placeholder="비밀번호 입력 (8-20자 영문,숫자,특수문자 포함)"
        type="password"
        value={pw}
        onChange={(e) => setPw(e.target.value)}
        aria-invalid={pw !== "" && !isPwValid}
        required
      />
      {!isPwValid && <span className="error-text">비밀번호는 8자 이상 입력하세요.</span>}

      <label className="label">비밀번호 재확인</label>
      <Input
        placeholder="비밀번호를 다시 입력해주세요."
        type="password"
        value={pw2}
        onChange={(e) => setPw2(e.target.value)}
        aria-invalid={pw2 !== "" && !isPwSame}
        required
      />
      {!isPwSame && <span className="error-text">비밀번호가 일치하지 않습니다.</span>}

      <Button type="submit" className="submit" disabled={!canNext || loading}>
        {loading ? "회원가입 중..." : "회원가입"}
      </Button>
    </form>
  );
};

export default SignupStepAccount;