# Leaper - 인플루언서 마케팅 플랫폼

인플루언서와 광고주를 연결하는 마케팅 플랫폼 서비스입니다.

## 🚀 기술 스택

- **Frontend**: React 19.1.1 + TypeScript 5.8.3
- **Build Tool**: Vite 7.1.2 + SWC
- **State Management**: Zustand 5.0.8
- **HTTP Client**: Axios 1.12.0
- **Server State**: React Query (@tanstack/react-query 5.87.4)
- **Linting**: ESLint + TypeScript ESLint

## 📁 프로젝트 구조

```
src/
├── pages/                    # 페이지 컴포넌트
│   ├── auth/                # 인증 관련 페이지
│   │   ├── influencer/      # 인플루언서 인증
│   │   │   ├── login/       # 인플루언서 로그인
│   │   │   └── register/    # 인플루언서 회원가입
│   │   └── advertiser/      # 광고주 인증
│   │       ├── login/       # 광고주 로그인
│   │       └── register/    # 광고주 회원가입
│   └── profile/             # 프로필 관리 페이지
│       ├── influencer/      # 인플루언서 프로필
│       └── advertiser/      # 광고주 프로필
├── components/              # 재사용 가능한 컴포넌트
│   ├── auth/               # 인증 관련 컴포넌트
│   └── common/             # 공통 컴포넌트
├── hooks/                  # 커스텀 훅
│   └── auth/               # 인증 관련 훅
├── stores/                 # Zustand 상태 관리
│   └── auth/               # 인증 상태 스토어
├── types/                  # TypeScript 타입 정의
│   └── auth/               # 인증 관련 타입
├── services/               # API 서비스
│   └── auth/               # 인증 API 서비스
├── utils/                  # 유틸리티 함수
│   └── auth/               # 인증 관련 유틸리티
├── constants/              # 상수 정의
│   └── auth/               # 인증 관련 상수
├── App.tsx                 # 메인 앱 컴포넌트
├── main.tsx                # 앱 진입점
└── index.css               # 글로벌 스타일
```

## 🎯 주요 기능

### 인증 시스템
- **인플루언서**: 회원가입, 로그인, 소셜 로그인
- **광고주**: 회원가입, 로그인, 소셜 로그인
- **사용자 타입별 분리된 인증 플로우**

### 프로필 관리
- **인플루언서**: 프로필 설정, 포트폴리오 관리
- **광고주**: 회사 정보, 캠페인 히스토리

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

## 📋 개발 계획

- [ ] 인플루언서 회원가입/로그인 페이지
- [ ] 광고주 회원가입/로그인 페이지
- [ ] 소셜 로그인 연동 (Google, Kakao, Naver)
- [ ] 프로필 관리 페이지
- [ ] 인증 상태 관리 (Zustand)
- [ ] API 연동 (Axios + React Query)

## 🔧 환경 설정

1. Node.js 18+ 설치
2. 의존성 설치: `npm install`
3. 개발 서버 실행: `npm run dev`
4. 브라우저에서 `http://localhost:5173` 접속

## 📝 브랜치 전략

- `dev-fe`: 프론트엔드 개발 브랜치
- `main`: 메인 브랜치