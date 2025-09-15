import apiClient from "../client";
import type {
  ApiResponse,
  AdvertiserLoginBody,
  AdvertiserLoginData,
  AdvertiserSignupBody,
  AdvertiserSignupData,
} from "../../types/advertiser/auth";
import type { AxiosError } from "axios";

export async function loginAdvertiser(
  body: AdvertiserLoginBody
): Promise<AdvertiserLoginData> {
  try {
    const res = await apiClient.post<ApiResponse<AdvertiserLoginData>>(
      "/auth/advertiser/login",
      body
    );
    if (res.data.status !== "SUCCESS") {
      throw new Error(res.data.message || "로그인 실패");
    }
    return res.data.data;
  } catch (e) {
    const err = e as AxiosError<{ message?: string }>;
    const serverMsg = err.response?.data?.message;
    const http = err.response?.status;

    if (http === 401) {
      throw new Error("아이디 또는 비밀번호가 올바르지 않습니다.");
    }
    throw new Error(serverMsg || "로그인 중 오류가 발생했습니다.");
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

    if (res.data.status !== "SUCCESS") {
      throw new Error(res.data.message || "회원가입 실패");
    }
    return res.data.data;
  } catch (e) {
    const err = e as AxiosError<{ message?: string }>;
    const serverMsg = err.response?.data?.message;
    throw new Error(serverMsg || "회원가입 중 오류가 발생했습니다.");
  }
}
