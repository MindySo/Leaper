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
          <p className="feature-subtitle">여러 플랫폼을 동시에 운영하는 당신을 위해</p>
          <h2 className="feature-title">
            유튜브, 인스타그램, 블로그 각각 흩어져있던 정보들을 한번에!
          </h2>
          <p className="feature-description">
            공식 API와 크롤링을 통한 필요한 정보를 한 곳에 모으다!
          </p>
        </div>
      </section>

      {/* Feature Section 2: Comment Sentiment Analysis */}
      <section className="feature-section">
        <div className="feature-container">
          <p className="feature-subtitle">사람들이 나의 채널을 얼마나 좋아할 지 궁금한 당신을 위해</p>
          <div className="sentiment-analysis">
            <div className="sentiment-visual">
              <div className="emoji-large">😊</div>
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
            <div className="sentiment-text">
              <h2 className="feature-title">
                댓글 감정 분석을 통해 계정의 호감도를 나타내줘요
              </h2>
              <p className="feature-description">
                AI를 활용한 댓글 감정분석으로 호감도를 수치로 변환해줘요
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section 3: Repeat of Integrated Information Management */}
      <section className="feature-section">
        <div className="feature-container">
          <p className="feature-subtitle">여러 플랫폼을 동시에 운영하는 당신을 위해</p>
          <h2 className="feature-title">
            유튜브, 인스타그램, 블로그 각각 흩어져있던 정보들을 한번에!
          </h2>
          <p className="feature-description">
            공식 API와 크롤링을 통한 필요한 정보를 한 곳에 모으다!
          </p>
        </div>
      </section>
    </div>
  );
};

export default HomePage;