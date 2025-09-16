
import apiClient from "../client";
import type { ApiResponse, ApiError, AdvertiserMe } from "../../types/advertiser/auth";
import type { AxiosError } from "axios";

const isSuccess = <T,>(r: ApiResponse<T>): r is { status: "SUCCESS"; data: T } =>
  r.status === "SUCCESS";
const isError = <T,>(r: ApiResponse<T>): r is ApiError =>
  r.status === "ERROR";

const mapMsg = (code?: string, http?: number, message?: string) => {
  if (http === 401) return "인증이 필요합니다.";
  if (code === "COMMON-002" || http === 500) return "서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.";
  return message || "내 정보 조회에 실패했습니다.";
};

export async function getAdvertiserMe(accessToken?: string): Promise<AdvertiserMe> {
  try {
    const res = await apiClient.get<ApiResponse<AdvertiserMe>>(
      "/advertiser",
      accessToken ? { headers: { authorization: `Bearer ${accessToken}` } } : undefined
    );
    const resp = res.data;
    if (isSuccess(resp)) return resp.data;
    if (isError(resp)) throw new Error(mapMsg(resp.code, 200, resp.message));
    throw new Error("내 정보 조회에 실패했습니다.");
  } catch (e) {
    const err = e as AxiosError<ApiError>;
    const http = err.response?.status;
    const code = err.response?.data?.code;
    const message = err.response?.data?.message;
    throw new Error(mapMsg(code, http, message));
  }
}
