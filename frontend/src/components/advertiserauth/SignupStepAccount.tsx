import React, { useState } from "react";
import { Input, Button } from "../common";

const emailRegex = /\S+@\S+\.\S+/;

const SignupStepAccount: React.FC<{
  defaultEmail?: string;
  onNext: (partial: { email: string; password: string }) => void;
}> = ({ defaultEmail = "", onNext }) => {
  const [email, setEmail] = useState(defaultEmail);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");

  const isEmailValid = !email || emailRegex.test(email);
  const isPwValid = !pw || pw.length >= 8;
  const isPwSame = !pw2 || pw === pw2;
  const canNext = emailRegex.test(email) && pw.length >= 8 && pw === pw2;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canNext) return;
    onNext({ email, password: pw });
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label className="label">아이디</label>
      <Input
        placeholder="아이디를 입력해주세요."
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        aria-invalid={email !== "" && !isEmailValid}
        required
      />
      {!isEmailValid && <span className="error-text">올바른 이메일 형식이 아닙니다.</span>}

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

      <Button type="submit" className="submit" disabled={!canNext}>
        회원가입
      </Button>
    </form>
  );
};

export default SignupStepAccount;