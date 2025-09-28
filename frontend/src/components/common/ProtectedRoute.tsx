import { type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

interface ProtectedRouteProps {
  children: ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  // localStorage에서 토큰 확인
  const token = localStorage.getItem('accessToken');
  
  // 토큰이 있으면 자식 컴포넌트 렌더링, 없으면 홈페이지로 리다이렉트
  return token ? <>{children}</> : <Navigate to="/" replace />;
};

export default ProtectedRoute;
