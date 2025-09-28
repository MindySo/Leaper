# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Frontend Development
```bash
cd frontend
npm run dev          # Start development server
npm run build        # Build for production with TypeScript compilation
npm run build:force  # Force build in production mode
npm run build:skip-types  # Build without TypeScript checks
npm run lint         # Run ESLint
npm run preview      # Preview built application
```

## Project Architecture

This is an influencer-advertiser platform with a React TypeScript frontend that connects influencers with advertisers and provides analytics dashboards.

### Core User Types
- **Influencers**: Connect social media accounts (YouTube, Instagram, Naver Blog) to track performance and trends
- **Advertisers**: Search and browse influencers for potential collaborations

### Frontend Architecture

**Tech Stack**: React 19 + TypeScript + Vite + React Router + Zustand + React Query + Axios

**Key Directories**:
- `frontend/src/components/` - Reusable UI components
  - `auth/` - Authentication forms and flows
  - `dashboard/` - Analytics and dashboard components
  - `advertiserBoard/` - Advertiser-specific components (search, filters)
  - `chat/` - Real-time messaging components
  - `layout/` - Layout components (headers, sidebars)
  - `common/` - Shared UI components
- `frontend/src/pages/` - Route components
  - `influencer/` - Influencer dashboard pages
  - `advertiser/` - Advertiser pages
  - `auth/` - Authentication pages
- `frontend/src/hooks/` - Custom React hooks
  - `auth/` - Authentication-related hooks
  - `search/` - Search and filtering hooks
  - `content/` - Content management hooks
  - `trend/` - Trend analysis hooks
- `frontend/src/api/` - API client and service functions
- `frontend/src/types/` - TypeScript type definitions
- `frontend/src/store/` - Zustand state management

### State Management
- **Zustand**: Primary state management with `userStore.ts` for user authentication and profile data
- **React Query**: Server state management and caching for API calls
- **localStorage**: Persistent storage for user data and tokens

### Authentication Flow
- **Influencers**: OAuth (Google) social login
- **Advertisers**: Traditional username/password authentication
- JWT tokens stored in localStorage with automatic header injection via axios interceptors

### Key Features
1. **Dashboard System**: Platform-specific dashboards (YouTube, Instagram, Blog) with analytics charts
2. **Search & Discovery**: Influencer search with category/platform filtering for advertisers
3. **Real-time Chat**: WebSocket-based messaging between influencers and advertisers
4. **Content Analytics**: Performance tracking, keyword trends, sentiment analysis
5. **Multi-platform Integration**: Support for YouTube, Instagram, and Naver Blog data

### Component Patterns
- Layout components wrap pages with appropriate headers/sidebars based on user type
- Protected routes require authentication via `ProtectedRoute` component
- Modal systems for content details and influencer profiles
- Custom hooks abstract API calls and business logic
- Consistent file naming: PascalCase for components, camelCase for hooks/utilities

### API Integration
- Base URL configured via `VITE_API_BASE_URL` environment variable
- Axios client with automatic JWT token injection
- Separate client for signup flows (no interceptors)
- API modules organized by feature area (auth, content, search, etc.)

### Development Notes
- Uses React 19 with concurrent features
- TypeScript strict mode enabled
- ESLint configured for React development
- Vite for fast development and building
- React Router v7 for routing