import apiClient from "../client";

export interface AdvertiserLoginBody {
  email: string;
  password: string;
}

export const loginAdvertiser = async (body: AdvertiserLoginBody) => {
  const { data } = await apiClient.post("/advertiser/login", body);
  return data;
};