import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../../styles/pages/LegalPage.css';

const PrivacyPolicyPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="legal-page">
      <div className="legal-container">
        <header className="legal-header">
          <button onClick={() => navigate(-1)} className="back-button">
            ← 뒤로가기
          </button>
          <h1>개인정보처리방침</h1>
        </header>

        <div className="legal-content">
          <section>
            <h2>제1조 (개인정보의 처리목적)</h2>
            <p>LEAPER는 다음의 목적을 위하여 개인정보를 처리합니다.</p>
            <ul>
              <li>회원가입 및 회원관리</li>
              <li>서비스 제공 및 계약의 이행</li>
              <li>인플루언서와 광고주 간의 매칭 서비스 제공</li>
              <li>고객문의 및 불만처리</li>
              <li>서비스 개선 및 새로운 서비스 개발</li>
            </ul>
          </section>

          <section>
            <h2>제2조 (개인정보의 처리 및 보유기간)</h2>
            <p>LEAPER는 법령에 따른 개인정보 보유・이용기간 또는 정보주체로부터 개인정보를 수집시에 동의받은 개인정보 보유・이용기간 내에서 개인정보를 처리・보유합니다.</p>
            <ul>
              <li>회원정보: 회원탈퇴 시까지</li>
              <li>서비스 이용기록: 3년</li>
              <li>결제정보: 5년</li>
            </ul>
          </section>

          <section>
            <h2>제3조 (개인정보의 제3자 제공)</h2>
            <p>LEAPER는 원칙적으로 정보주체의 개인정보를 수집・이용 목적으로 명시한 범위 내에서 처리하며, 정보주체의 사전 동의 없이는 본래의 목적 범위를 초과하여 처리하거나 제3자에게 제공하지 않습니다.</p>
          </section>

          <section>
            <h2>제4조 (개인정보처리 위탁)</h2>
            <p>LEAPER는 원활한 개인정보 업무처리를 위하여 다음과 같이 개인정보 처리업무를 위탁하고 있습니다.</p>
            <ul>
              <li>위탁받는 자: Google LLC</li>
              <li>위탁하는 업무의 내용: 소셜 로그인 서비스</li>
            </ul>
          </section>

          <section>
            <h2>제5조 (정보주체와 법정대리인의 권리・의무 및 그 행사방법)</h2>
            <p>정보주체는 LEAPER에 대해 언제든지 다음 각 호의 개인정보 보호 관련 권리를 행사할 수 있습니다.</p>
            <ul>
              <li>개인정보 처리정지 요구</li>
              <li>개인정보 열람요구</li>
              <li>개인정보 정정・삭제요구</li>
              <li>개인정보 처리정지 요구</li>
            </ul>
          </section>

          <section>
            <h2>제6조 (개인정보의 안전성 확보조치)</h2>
            <p>LEAPER는 개인정보의 안전성 확보를 위해 다음과 같은 조치를 취하고 있습니다.</p>
            <ul>
              <li>개인정보 취급 직원의 최소화 및 교육</li>
              <li>개인정보에 대한 접근 제한</li>
              <li>개인정보의 암호화</li>
              <li>접속기록의 보관 및 위변조 방지</li>
            </ul>
          </section>

          <section>
            <h2>제7조 (개인정보 보호책임자)</h2>
            <p>LEAPER는 개인정보 처리에 관한 업무를 총괄해서 책임지고, 개인정보 처리와 관련한 정보주체의 불만처리 및 피해구제 등을 위하여 아래와 같이 개인정보 보호책임자를 지정하고 있습니다.</p>
            <div className="contact-info">
              <p><strong>개인정보보호책임자</strong></p>
              <p>이메일: dnlem5415@gmail.com</p>
              <p>전화번호: 010-9673-9678</p>
            </div>
          </section>

          <section>
            <h2>제8조 (개인정보처리방침 변경)</h2>
            <p>이 개인정보처리방침은 시행일로부터 적용되며, 법령 및 방침에 따른 변경내용의 추가, 삭제 및 정정이 있는 경우에는 변경사항의 시행 7일 전부터 공지사항을 통하여 고지할 것입니다.</p>
            <p className="effective-date">시행일자: 2025년 9월 27일</p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicyPage;