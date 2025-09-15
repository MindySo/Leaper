import apiClient from "../client";
import type {
  ApiResponse,
  AdvertiserLoginBody,
  AdvertiserLoginData,
  AdvertiserSignupBody,
  AdvertiserSignupData,
  ApiError,
} from "../../types/advertiser/auth";
import type { AxiosError } from "axios";

const mapMsg = (code ?: string, http?:number) =>{
  if(code === "USER-005" || http === 401){
    return "아이디 또는 비밀번호가 올바르지 않습니다.";
  }
  if(code === "COMMON-002" || http === 500){
    return "서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요";
  }
  if(!http) return "네트워크 오류가 발생했습니다. 연결을 확인해주세요.";
  return "로그인 중 오류가 발생했습니다.";
};

const isSuccess = <T,>(resp: ApiResponse<T>): resp is { status: "SUCCESS"; data: T } => {
  return resp.status === "SUCCESS";
};

export async function loginAdvertiser(
  body: AdvertiserLoginBody
): Promise<AdvertiserLoginData> {
  try {
    const res = await apiClient.post<ApiResponse<AdvertiserLoginData>>(
      "/auth/advertiser/login",
      body
    );

    const resp = res.data;

    if (isSuccess(resp)) {
      return resp.data;
    } else {
      throw new Error(mapMsg(resp.code, 200));
    }
  } catch (e) {
    const err = e as AxiosError<ApiError>;
    const http = err.response?.status;
    const code = err.response?.data?.code;
    throw new Error(mapMsg(code, http));
  }
}

export async function signupAdvertiser(
  body: AdvertiserSignupBody
): Promise<AdvertiserSignupData> {
  try {
    const formData = new FormData();
    formData.append("loginId", body.loginId);
    formData.append("password", body.password);
    formData.append("brandName", body.brandName);
    formData.append("bio", body.bio);
    formData.append("businessRegNo", body.businessRegNo);
    formData.append("representativeName", body.representativeName);
    formData.append("companyEmail", body.companyEmail);
    formData.append("openingDate", body.openingDate);
    if (body.companyProfileImage) {
      formData.append("companyProfileImage", body.companyProfileImage);
    }

    const res = await apiClient.post<ApiResponse<AdvertiserSignupData>>(
      "/advertiser/signup",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    );

    const resp = res.data;

    if (isSuccess(resp)) {
      return resp.data;
    } else {
      throw new Error(mapMsg(resp.code, 200));
    }
  } catch (e) {
    const err = e as AxiosError<ApiError>;
    const http = err.response?.status;
    const code = err.response?.data?.code;
    throw new Error(mapMsg(code, http));
  }
}
