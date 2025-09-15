
export type ApiSuccess<T> = {
  status : "SUCCESS";
  data : T;
};

export type ApiError = {
  status : "ERROR";
  data : null;
  code : "USER-005" | "COMMON-002" |string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export type AdvertiserLoginBody = {
  loginId: string;
  password: string;
}

export interface AdvertiserLoginData {
  advertiserId: string;
  accessToken: string;

}

export type AdvertiserSignupData = {
  advertiserId: string;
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
  companyEmail: string;
  openingDate: string;          
  companyProfileImage: File | null;
}

