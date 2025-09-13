# Leaper - 인플루언서 마케팅 플랫폼

인플루언서와 광고주를 연결하는 마케팅 플랫폼 서비스입니다.

## 🚀 기술 스택

- **Frontend**: React 19.1.1 + TypeScript 5.8.3
- **Build Tool**: Vite 7.1.2 + SWC
- **Routing**: React Router DOM 7.9.1
- **State Management**: Zustand 5.0.8
- **HTTP Client**: Axios 1.12.0
- **Server State**: React Query (@tanstack/react-query 5.87.4)
- **Linting**: ESLint + TypeScript ESLint

## 📁 프로젝트 구조

```
src/
├── components/              # 재사용 가능한 컴포넌트
│   ├── common/             # 공통 컴포넌트
│   │   ├── Input.tsx       # 입력 필드 컴포넌트
│   │   ├── Input.css
│   │   ├── Textarea.tsx    # 텍스트 영역 컴포넌트
│   │   ├── Textarea.css
│   │   ├── Button.tsx      # 버튼 컴포넌트
│   │   ├── Button.css
│   │   ├── FileUpload.tsx  # 파일 업로드 컴포넌트
│   │   ├── FileUpload.css
│   │   └── index.ts        # export 파일
│   └── influencerauth/     # 인플루언서 인증 관련
│       ├── InfluencerSignup.tsx
│       └── InfluencerSignup.css
├── pages/                  # 페이지 컴포넌트
│   ├── HomePage.tsx        # 랜딩 페이지
│   ├── HomePage.css
│   └── InfluencerSignupPage.tsx
├── App.tsx                 # 메인 앱 컴포넌트 (라우팅)
├── main.tsx                # 앱 진입점
└── index.css               # 글로벌 스타일
```

## 🎯 주요 기능

### 현재 구현된 기능
- **랜딩 페이지**: 서비스 소개 및 인플루언서 회원가입 유도
- **인플루언서 회원가입**: 프로필 이미지, 닉네임, 소개, 생년월일, 성별 입력
- **반응형 디자인**: 데스크톱/모바일 대응
- **공통 컴포넌트**: 재사용 가능한 UI 컴포넌트

### 개발 예정 기능
- **소셜 로그인**: Google OAuth 연동
- **광고주 회원가입/로그인**
- **프로필 관리**
- **API 연동**

## 🧩 공통 컴포넌트 사용법

### Input 컴포넌트
```tsx
import { Input } from '../components/common';

// 기본 텍스트 입력
<Input
  type="text"
  label="닉네임"
  value={nickname}
  onChange={(e) => setNickname(e.target.value)}
  placeholder="닉네임을 입력하세요"
  required={true}
/>

// 이메일 입력
<Input
  type="email"
  label="이메일"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
  placeholder="example@email.com"
  required={true}
/>

// 날짜 입력 (생년월일)
<Input
  type="date"
  label="생년월일"
  value={birthDate}
  onChange={(e) => setBirthDate(e.target.value)}
  required={true}
  min="1920-01-01"
  max={new Date().toISOString().split('T')[0]}
/>
```

### Textarea 컴포넌트
```tsx
import { Textarea } from '../components/common';

<Textarea
  label="한줄 소개"
  value={introduction}
  onChange={(e) => setIntroduction(e.target.value)}
  placeholder="당신에 대해서 소개글을 입력해주세요"
  rows={3}
  required={true}
/>
```

### Button 컴포넌트
```tsx
import { Button } from '../components/common';

// 기본 버튼
<Button
  variant="primary"
  size="medium"
  onClick={handleSubmit}
>
  제출하기
</Button>

// 제출 버튼
<Button
  type="submit"
  variant="primary"
  size="large"
  className="submit-button"
>
  회원가입하기
</Button>

// 보조 버튼
<Button
  variant="outline"
  size="small"
  onClick={handleCancel}
>
  취소
</Button>
```

### FileUpload 컴포넌트
```tsx
import { FileUpload } from '../components/common';

<FileUpload
  label="대표이미지 등록"
  required={true}
  accept="image/*"
  onFileSelect={(file) => setProfileImage(file)}
  placeholder="첨부할 파일 이미지 등을 끌어다 놓으세요."
/>
```

## 🎨 컴포넌트 특징

### Input 컴포넌트
- **지원 타입**: text, email, password, date
- **기능**: 라벨, 필수 표시, 플레이스홀더, 유효성 검사
- **스타일**: 포커스 효과, 에러 상태 표시

### Textarea 컴포넌트
- **기능**: 여러 줄 텍스트 입력, 크기 조절
- **스타일**: Input과 동일한 디자인 시스템

### Button 컴포넌트
- **Variant**: primary, secondary, outline
- **Size**: small, medium, large
- **기능**: 호버 효과, 비활성화 상태, 타입 지정

### FileUpload 컴포넌트
- **기능**: 드래그 앤 드롭, 이미지 미리보기, 파일 선택
- **스타일**: 시각적 피드백, 호버 효과

## 🛠️ 개발 명령어

```bash
# 개발 서버 실행
npm run dev

# 프로덕션 빌드
npm run build

# 빌드 미리보기
npm run preview

# 린팅
npm run lint
```

## 🔧 환경 설정

1. Node.js 18+ 설치
2. 의존성 설치: `npm install`
3. 개발 서버 실행: `npm run dev`
4. 브라우저에서 `http://localhost:5173` 접속

## 📋 개발 진행 상황

### ✅ 완료된 기능
- [x] 프로젝트 초기 설정 (Vite + React + TypeScript)
- [x] 라우팅 설정 (React Router)
- [x] 공통 컴포넌트 개발 (Input, Textarea, Button, FileUpload)
- [x] 랜딩 페이지 구현
- [x] 인플루언서 회원가입 페이지 구현
- [x] 반응형 디자인 적용
- [x] 컴포넌트 구조 최적화

### 🚧 개발 예정
- [ ] Google OAuth 연동
- [ ] API 연동 (Axios + React Query)
- [ ] 상태 관리 (Zustand)
- [ ] 광고주 회원가입/로그인
- [ ] 프로필 관리 페이지
- [ ] 유효성 검사 강화

## 📝 브랜치 전략

- `dev-fe`: 프론트엔드 개발 브랜치
- `main`: 메인 브랜치