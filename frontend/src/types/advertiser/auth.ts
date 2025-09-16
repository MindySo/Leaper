export type ApiStatus = "SUCCESS" | "ERROR";

export type ApiResponse<T> =
  | { status: "SUCCESS"; data: T }
  | { status: "ERROR"; data: null; code?: string; message?: string };

export type ApiError = Extract<ApiResponse<unknown>, { status: "ERROR" }>;

export interface AdvertiserLoginBody {
  loginId: string;
  password: string;
}

export interface AdvertiserLoginData {
  accessToken: string;
  refreshToken?: string;
  advertiserId: number;
}

export type AdvertiserSignupData = {
  advertiserId: number;
  accessToken?: string;
  refreshToken?: string;
};

export interface AdvertiserSignupBody {
  loginId: string;
  password: string;
  brandName: string;
  bio: string;
  businessRegNo: string;
  representativeName: string;
  openingDate: string;
  companyProfileImage: File | null;
}

export interface AdvertiserMe {
  advertiserId: number;
  brandName: string;
  companyName: string;
  companyProfileImageUrl: string | null;
  representativeName: string;
  business_reg_no: string;
  opening_date: string;
}
