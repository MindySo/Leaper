import apiClient from "../client";
import type {
  ApiResponse,
  AdvertiserLoginBody,
  AdvertiserLoginData,
} from "../../types/advertiser/auth";

export async function loginAdvertiser(
  body: AdvertiserLoginBody
): Promise<AdvertiserLoginData> {
  const res = await apiClient.post<ApiResponse<AdvertiserLoginData>>(
    "/advertiser/login",
    body
  );
  if (res.data.status !== "SUCCESS") {
    throw new Error(res.data.message || "로그인 실패");
  }
  return res.data.data;
}