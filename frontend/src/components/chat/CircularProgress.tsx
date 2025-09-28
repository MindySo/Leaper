import React from 'react';
import '../../styles/chat/CircularProgress.css';

interface CircularProgressProps {
  score: number; // 0-100
  size?: number; // 원의 크기 (px)
  strokeWidth?: number; // 선 두께
  label?: string; // 라벨 (예: "AI 분석")
  platform?: string; // 플랫폼 타입 (YOUTUBE, INSTAGRAM, NAVER)
}

const CircularProgress: React.FC<CircularProgressProps> = ({
  score,
  size = 80,
  strokeWidth = 6,
  label = "AI 분석",
  platform
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  // 플랫폼별 색상 또는 점수별 색상 결정
  const getColor = (score: number, platform?: string) => {
    // 플랫폼별 색상 우선 적용
    if (platform === 'YOUTUBE') return '#FF0000'; // 유튜브 빨간색
    if (platform === 'INSTAGRAM') return '#E4405F'; // 인스타그램 핑크색
    if (platform === 'NAVER') return '#03C75A'; // 네이버 초록색

    // 플랫폼이 없으면 점수별 색상
    if (score >= 80) return '#22c55e'; // 초록색 (좋음)
    if (score >= 60) return '#eab308'; // 노란색 (보통)
    if (score >= 40) return '#f97316'; // 주황색 (나쁨)
    return '#ef4444'; // 빨간색 (매우 나쁨)
  };

  const color = getColor(score, platform);

  return (
    <div className="circular-progress" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="circular-progress-svg">
        {/* 배경 원 */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth={strokeWidth}
        />
        {/* 진행 원 */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          style={{
            strokeDasharray: circumference,
            strokeDashoffset: offset,
            transform: 'rotate(-90deg)',
            transformOrigin: '50% 50%',
            transition: 'stroke-dashoffset 0.5s ease-in-out'
          }}
        />
      </svg>

      {/* 중앙 텍스트 */}
      <div className="circular-progress-content">
        <div className="circular-progress-score">{score}</div>
        <div className="circular-progress-label">{label}</div>
      </div>
    </div>
  );
};

export default CircularProgress;