import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

export default function AuthCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const isNew = params.get("isNew");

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
  }, [params, navigate]);

  return <div>로그인 처리 중...</div>;
}