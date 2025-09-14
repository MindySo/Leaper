import apiClient from "../client";
import type { AdvertiserLoginBody, AdvertiserLoginResponse } from "../../types/advertiser/auth";

export const loginAdvertiser = async (
  body: AdvertiserLoginBody
): Promise<AdvertiserLoginResponse> => {
  const { data } = await apiClient.post("/advertiser/login", body);
  return data;
};