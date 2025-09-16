import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

export default function AuthCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const isNew = params.get("isNew");

    // 팝업 창에서 실행 중인지 확인
    if (window.opener) {
      // 팝업 창에서 실행 중
      if (isNew === "true") {
        const token = params.get("registrationToken");
        // 부모 창에 신규 회원 정보 전달
        window.opener.postMessage({
          type: 'GOOGLE_LOGIN_SUCCESS',
          isNew: true,
          registrationToken: token
        }, window.location.origin);
        window.close();
      } else {
        const token = params.get("token");
        const influencerId = params.get("influencerId");
        localStorage.setItem("accessToken", token || "");
        localStorage.setItem("influencerId", influencerId || "");
        // 부모 창에 기존 회원 정보 전달
        window.opener.postMessage({
          type: 'GOOGLE_LOGIN_SUCCESS',
          isNew: false,
          token: token,
          influencerId: influencerId
        }, window.location.origin);
        window.close();
      }
    } else {
      // 일반 페이지에서 실행, 백업로직임 혹시나 팝업 작동안할까봐 
      if (isNew === "true") {
        const token = params.get("registrationToken");
        navigate(`/influencer/signup?registrationToken=${token}`, { replace: true });
      } else {
        const token = params.get("token");
        const influencerId = params.get("influencerId");
        localStorage.setItem("accessToken", token || "");
        localStorage.setItem("influencerId", influencerId || "");
        navigate("/dashboard", { replace: true });
      }
    }
  }, [params, navigate]);

  return <div>로그인 처리 중...</div>;
}