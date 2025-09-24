import apiClient from "../../client";
import type {
  ApiResponse,
  AdvertiserLoginBody,
  AdvertiserLoginData,
  AdvertiserSignupBody,
  AdvertiserSignupData,
  ApiError,
} from "../../../types/auth";
import type { AxiosError } from "axios";

const mapMsg = (code?: string, http?: number) => {
  if (code === "USER-005" || http === 401) {
    return "아이디 또는 비밀번호가 올바르지 않습니다.";
  }
  if (code === "ADVERTISER-003" || http === 409) {
    return "이미 사용중인 아이디입니다.";
  }
  if (code === "ADVERTISER-005" || http === 400) {
    return "사업자 등록정보가 일치하지 않습니다.";
  }
  if (code === "COMMON-002" || http === 500) {
    return "서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
  }
  if (!http) return "네트워크 오류가 발생했습니다. 연결을 확인해주세요.";
  return "요청 처리 중 오류가 발생했습니다.";
};

const isSuccess = <T,>(
  resp: ApiResponse<T>
): resp is { status: "SUCCESS"; data: T } => resp.status === "SUCCESS";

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
      throw new Error(mapMsg((resp as any).code, res.status));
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
    formData.append("openingDate", body.openingDate);


    if (body.companyProfileImage) {
      formData.append("companyProfileImage", body.companyProfileImage);
    }


    const res = await apiClient.post<ApiResponse<AdvertiserSignupData>>(
      "/advertiser/signup",
      formData
    );

    const resp = res.data;
    if (isSuccess(resp)) {
      return resp.data;
    } else {
      throw new Error(mapMsg((resp as any).code, res.status));
    }
  } catch (e) {
    const err = e as AxiosError<ApiError>;
    const http = err.response?.status;
    const code = err.response?.data?.code;
    throw new Error(mapMsg(code, http));
  }
}

export async function checkDuplicateId(
  loginId: string
): Promise<ApiResponse<{}>> {
  try {

    const res = await apiClient.get<ApiResponse<{}>>(
      `/advertiser/duplicate`,
      { params: { loginId } }
    );
    return res.data; 
  } catch (e) {
    const err = e as AxiosError<ApiError>;
    const http = err.response?.status;
    const code = err.response?.data?.code; 
    throw new Error(mapMsg(code, http));
  }
}


export async function validateBusiness(body: {
  businessRegNo: string;
  representativeName: string;
  openingDate: string; 
}): Promise<ApiResponse<{}>> {
  try {

    const res = await apiClient.post<ApiResponse<{}>>(
      "/advertiser/business/validate",
      body
    );
    return res.data; 
  } catch (e) {
    const err = e as AxiosError<ApiError>;
    const http = err.response?.status;
    const code = err.response?.data?.code;
    throw new Error(mapMsg(code, http));
  }
}

console.log('[ENV] VITE_API_BASE_URL =', import.meta.env.VITE_API_BASE_URL);
console.log('[apiClient] baseURL =', apiClient.defaults.baseURL);
