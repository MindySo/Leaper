import  { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/pages/HomePage.css';

const HomePage = () => {
  const navigate = useNavigate();
  const [progressValue, setProgressValue] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  
  useEffect(() => {
    window.scrollTo(0, 0);
    
    // 토큰이 있으면 대시보드로 리다이렉트
    const token = localStorage.getItem('accessToken');
    if (token) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  // 에너지바 애니메이션 효과
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsAnimating(true);
      setProgressValue(95);
    }, 1000); // 1초 후 애니메이션 시작

    return () => clearTimeout(timer);
  }, []);

  // 프로그레스바 반복 애니메이션
  useEffect(() => {
    if (!isAnimating) return;

    const interval = setInterval(() => {
      setProgressValue(prev => {
        if (prev >= 95) {
          return 0; // 95%에 도달하면 0%로 리셋
        } else {
          return prev + 10; // 10%씩 증가
        }
      });
    }, 500); // 0.5초마다 업데이트

    return () => clearInterval(interval);
  }, [isAnimating]);

  const handleProgressBarClick = () => {
    setIsAnimating(false);
    setProgressValue(0);
    
    // 클릭 시 다시 애니메이션 시작
    setTimeout(() => {
      setIsAnimating(true);
      setProgressValue(95);
    }, 100);
  };

  const handleGoogleLogin = () => {
    const oauthUrl = import.meta.env.VITE_GOOGLE_OAUTH_URL;
    
    // 팝업 창으로 구글 로그인 페이지 열기
    const popup = window.open(
      oauthUrl,
      'googleLogin',
      'width=500,height=600,scrollbars=yes,resizable=yes'
    );

    // 팝업 창에서 메시지 수신 대기
    const messageListener = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      
      if (event.data.type === 'GOOGLE_LOGIN_SUCCESS') {
        // 로그인 성공 시 팝업 닫기
        popup?.close();
        window.removeEventListener('message', messageListener);
        
        if (event.data.isNew) {
          // 신규 회원 - 회원가입 페이지로 이동
          window.location.href = `/influencer/signup?registrationToken=${event.data.registrationToken}`;
        } else {
          // 기존 회원 - 토큰 저장 후 Dashboard로 이동
          localStorage.setItem('accessToken', event.data.token);
          localStorage.setItem('influencerId', event.data.influencerId);
          window.location.href = '/dashboard';
        }
      } else if (event.data.type === 'GOOGLE_LOGIN_ERROR') {
        // 로그인 실패 시 팝업 닫기
        popup?.close();
        window.removeEventListener('message', messageListener);
        alert('로그인에 실패했습니다.');
      }
    };

    window.addEventListener('message', messageListener);

    // 팝업이 닫혔는지 주기적으로 확인
    const checkClosed = setInterval(() => {
      if (popup?.closed) {
        clearInterval(checkClosed);
        window.removeEventListener('message', messageListener);
      }
    }, 1000);
  };

  const handleAdvertiserLogin = () => {
    navigate('/advertiser/login');
  };

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="hero-section">
      
        
        <div className="hero-content">
          <h1 className="main-title">
            인플루언서로 도약하는 모든 크리에이터를<br />
            위한 성장 플랫폼, LEAPER
          </h1>
          
          <button onClick={handleGoogleLogin} className="google-button">
         구글로 시작하기
          </button>
          
          <button onClick={handleAdvertiserLogin} className="advertiser-link">
            혹시 광고주이신가요?
          </button>
        </div>
      </section>

      {/* Feature Section 1: Integrated Information Management */}
      <section className="feature-section">
        <div className="feature-container">
          <div className="feature-header">
          <p className="feature-subtitle">여러 플랫폼을 동시에 운영하는 당신을 위해</p>
            <h2 className="feature-title">
              유튜브, 인스타그램, 블로그 각각 흩어져있던 정보들을 
              <span className="highlight-text"> 한번에!</span>
            </h2>
            <p className="feature-description">
              공식 API와 크롤링을 통한 필요한 정보를 한 곳에 모으다!
            </p>
          </div>
          
          <div className="scattered-platforms">
            <div className="scattered-item youtube-scattered">
              <div className="scattered-header">
                <div className="scattered-logo">
                  <img src="/images/youtube-logo.svg" alt="YouTube" className="scattered-logo-image" />
                </div>
                <div className="platform-title">YouTube Studio</div>
              </div>
              <div className="mini-chart youtube-chart">
                <div className="chart-title">조회수 추이</div>
                <div className="chart-bars">
                  <div className="bar" style={{ height: '60%' }}></div>
                  <div className="bar" style={{ height: '80%' }}></div>
                  <div className="bar" style={{ height: '45%' }}></div>
                  <div className="bar" style={{ height: '90%' }}></div>
                  <div className="bar" style={{ height: '70%' }}></div>
                  <div className="bar" style={{ height: '85%' }}></div>
                </div>
              </div>
              <div className="scattered-data">
                <div className="data-point">구독자 1.2M</div>
                <div className="data-point">조회수 45K</div>
                <div className="data-point">평점 4.8</div>
              </div>
            </div>
            
            <div className="scattered-item instagram-scattered">
              <div className="scattered-header">
                <div className="scattered-logo">
                  <img src="/images/instagram-logo.svg" alt="Instagram" className="scattered-logo-image" />
                </div>
                <div className="platform-title">Instagram Insights</div>
              </div>
              <div className="mini-chart instagram-chart">
                <div className="chart-title">참여율</div>
                <div className="circular-progress">
                  <div className="progress-ring">
                    <svg className="progress-circle" width="60" height="60">
                      <circle cx="30" cy="30" r="25" fill="none" stroke="#e2e8f0" strokeWidth="4"/>
                      <circle cx="30" cy="30" r="25" fill="none" stroke="#e1306c" strokeWidth="4" 
                              strokeDasharray="157" strokeDashoffset="47" strokeLinecap="round"/>
                    </svg>
                    <div className="progress-text">6.2%</div>
                  </div>
                </div>
              </div>
              <div className="scattered-data">
                <div className="data-point">팔로워 850K</div>
                <div className="data-point">좋아요 12K</div>
                <div className="data-point">참여율 6.2%</div>
              </div>
            </div>
            
            <div className="scattered-item blog-scattered">
              <div className="scattered-header">
                <div className="scattered-logo">
                  <img src="/images/naver-logo.svg" alt="Naver Blog" className="scattered-logo-image" />
                </div>
                <div className="platform-title">Naver Analytics</div>
              </div>
              <div className="mini-chart blog-chart">
                <div className="chart-title">방문자 수</div>
                <div className="line-chart">
                  <svg width="100" height="40" viewBox="0 0 100 40">
                    <polyline points="0,35 20,25 40,30 60,15 80,20 100,10" 
                              fill="none" stroke="#03c75a" strokeWidth="2"/>
                    <circle cx="20" cy="25" r="2" fill="#03c75a"/>
                    <circle cx="40" cy="30" r="2" fill="#03c75a"/>
                    <circle cx="60" cy="15" r="2" fill="#03c75a"/>
                    <circle cx="80" cy="20" r="2" fill="#03c75a"/>
                    <circle cx="100" cy="10" r="2" fill="#03c75a"/>
                  </svg>
                </div>
              </div>
              <div className="scattered-data">
                <div className="data-point">방문자 320K</div>
                <div className="data-point">댓글 2.1K</div>
                <div className="data-point">체류시간 3.5h</div>
              </div>
            </div>
          </div>
          
          <div className="integration-arrow">
            <div className="arrow-icon">⬇️</div>
            <div className="arrow-text">LEAPER로 통합</div>
          </div>
          
          <div className="unified-dashboard">
            <div className="dashboard-header">
              <h3 className="dashboard-title">LEAPER 통합 대시보드</h3>
              <div className="dashboard-icon">📊</div>
            </div>
            
            <div className="unified-charts">
              <img src="/images/mock.png" alt="성장 추이 차트" className="chart-image" />
            </div>
            
            <div className="unified-metrics">
              <div className="unified-metric">
                <span className="metric-label">총 팔로워</span>
                <span className="metric-value">2.37M</span>
              </div>
              <div className="unified-metric">
                <span className="metric-label">총 조회수</span>
                <span className="metric-value">57K</span>
              </div>
              <div className="unified-metric">
                <span className="metric-label">평균 참여율</span>
                <span className="metric-value">5.2%</span>
              </div>
            </div>
          </div>
          
        </div>
      </section>

      {/* Feature Section 2: Comment Sentiment Analysis */}
      <section className="feature-section sentiment-section">
        <div className="feature-container">
          <div className="sentiment-analysis">
            <div className="sentiment-visual">
              <div className="emoji-large">
                <img src="/images/bigeyes.svg" alt="Big Eyes Emoji" style={{ width: '80px', height: '80px' }} />
              </div>
              <div className="score-display">
                <div className="score-number">{progressValue}점</div>
                <div 
                  className="progress-bar" 
                  onClick={handleProgressBarClick}
                  style={{ cursor: 'pointer' }}
                >
                  <div 
                    className={`progress-fill ${isAnimating ? 'animate' : ''}`}
                    style={{ width: `${progressValue}%` }}
                  ></div>
                </div>
              </div>
            </div>
            
            <div className="feature-header">
              <p className="feature-subtitle">사람들이 나의 채널을 얼마나 좋아할 지 궁금한 당신을 위해</p>
              <h2 className="feature-title">
                댓글 감정 분석을 통해<br />
                계정의 호감도를 나타내줘요
              </h2>
              <p className="feature-description">
                AI를 활용한 댓글 감정분석으로 호감도를 수치로 변환해줘요
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section 3: MCN 역할 대체 */}
      <section className="feature-section matching-section">
        <div className="feature-container">
          <div className="feature-header">
            <p className="feature-subtitle">MCN 없이도 안전하고 수익성 높은 협업을 원하는 당신을 위해</p>
          <h2 className="feature-title">
              광고주와 직접 매칭하여 MCN의 역할을 대체하세요 🤝💼
          </h2>
          <p className="feature-description">
              AI 매칭, 실시간 채팅, 계약 관리까지 모든 것을 한 곳에서 🎯✨
            </p>
          </div>
          
          <div className="matching-showcase">
            <div className="matching-card">
              <div className="matching-icon">🔍</div>
              <h3 className="matching-title">인플루언서 검색</h3>
              <div className="verification-badges">
                <div className="badge-item">
                  <span className="badge-icon">✓</span>
                  <span className="badge-text">계정 규모별 필터링</span>
                </div>
                <div className="badge-item">
                  <span className="badge-icon">✓</span>
                  <span className="badge-text">콘텐츠 유형별 검색</span>
                </div>
                <div className="badge-item">
                  <span className="badge-icon">✓</span>
                  <span className="badge-text">카테고리별 분류</span>
                </div>
              </div>
            </div>
            
            <div className="matching-card">
              <div className="matching-icon">💬</div>
              <h3 className="matching-title">실시간 채팅</h3>
              <div className="verification-badges">
                <div className="badge-item">
                  <span className="badge-icon">⚡</span>
                  <span className="badge-text">즉시 소통</span>
                </div>
                <div className="badge-item">
                  <span className="badge-icon">⏱️</span>
                  <span className="badge-text">협상 시간 단축</span>
                </div>
                <div className="badge-item">
                  <span className="badge-icon">🔍</span>
                  <span className="badge-text">법인 인증된 사용자간 소통</span>
                </div>
              </div>
            </div>
            
            <div className="matching-card coming-soon">
              <div className="matching-icon">📋</div>
              <h3 className="matching-title">계약 관리</h3>
              <div className="coming-soon-badge">
                <span className="coming-soon-text">추후 오픈</span>
              </div>
              <div className="verification-badges blurred">
                <div className="badge-item">
                  <span className="badge-icon">📄</span>
                  <span className="badge-text">디지털 계약서</span>
                </div>
                <div className="badge-item">
                  <span className="badge-icon">⚖️</span>
                  <span className="badge-text">법적 보호</span>
                </div>
                <div className="badge-item">
                  <span className="badge-icon">📊</span>
                  <span className="badge-text">진행 상황 추적</span>
                </div>
              </div>
            </div>
          </div>
          
          <div className="matching-benefits">
            <div className="benefit-card">
              <div className="benefit-icon">🚫</div>
              <h4 className="benefit-title">MCN 불필요</h4>
              <p className="benefit-description">중간 수수료 없이 광고주와 직접 연결되어 더 높은 수익</p>
            </div>
            <div className="benefit-card">
              <div className="benefit-icon">💬</div>
              <h4 className="benefit-title">실시간 소통</h4>
              <p className="benefit-description">채팅을 통한 즉시적인 협상과 투명한 커뮤니케이션</p>
            </div>
            <div className="benefit-card">
              <div className="benefit-icon">📋</div>
              <h4 className="benefit-title">완전한 관리</h4>
              <p className="benefit-description">매칭부터 계약까지 모든 과정을 한 플랫폼에서 관리</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;