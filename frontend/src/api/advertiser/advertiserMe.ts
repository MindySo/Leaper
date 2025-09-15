import type { ApiResponse } from "../../types/advertiser/auth";
import apiClient from "../client";

export interface AdvertiserMe {
  advertiserId: number;
  brandName: string;
  companyName: string;
  companyProfileImageUrl: string | null;
}

export async function getAdvertiserMe(accessToken: string): Promise<AdvertiserMe> {
  const res = await apiClient.get<ApiResponse<AdvertiserMe>>(
    "/advertiser", 
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (res.data.status !== "SUCCESS") {
    throw new Error(res.data.message || "내 정보 조회 실패");
  }
  return res.data.data;
}