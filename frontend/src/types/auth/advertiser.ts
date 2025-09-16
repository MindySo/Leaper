export type ApiSuccess<T> = {
  status : "SUCCESS";
  data : T;
};

export type ApiError = {
  status : "ERROR";
  data : null;
  code : "ADVERTISER-003" | "ADVERTISER-005" | "USER-005" | "COMMON-002" |string;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export type AdvertiserLoginBody = {
  loginId: string;
  password: string;
}

export interface AdvertiserLoginData {
  advertiserId: string;
  accessToken: string;
  refreshToken?: string;

}

export type AdvertiserSignupSuccessData = {} | {
  advertiserId?: string;
  accessToken?: string;
  refreshToken?: string;
}

export type AdvertiserSignupData = AdvertiserSignupSuccessData;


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

export type DuplicateCheckResponse = ApiResponse<{}>;

export interface BusinessValidateBody {
  businessRegNo : string;
  representativeName : string;
  openingDate : string;
}

export type BusinessValidateResponse = ApiResponse<{}>;

export interface AdvertiserMe {
  advertiserId: string;
  loginId: string;
  brandName?: string;
  companyName?: string;
  bio?: string;
  businessRegNo?: string;
  representativeName?: string;
  companyEmail?: string;
  openingDate?: string;
  companyProfileImageUrl?: string;
}
