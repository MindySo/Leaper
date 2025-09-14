export type ApiStatus = "SUCCESS" | "ERROR";
export interface ApiResponse<T>{
  status : ApiStatus;
  data : T;
  message? : string;
}
export interface AdvertiserLoginBody {
  loginId: string;
  password: string;
}

export interface AdvertiserLoginData {
  accessToken: string;
  refreshToken?: string;
  advertiserId: number;

}

export type SignupData = {

  email: string;
  password: string;
  brandName: string;
  companyDesc: string;
  bizNumber: string;
  ceoName: string;
  companyEmail: string;
  logoFile: File | null;
};

export interface AdvertiserSignupBody {
  email: string;
  password: string;
  brandName: string;
  companyDesc: string;
  bizNumber: string;
  ceoName: string;
  companyEmail: string;
}

export interface AdvertiserSignupResponse {
  advertiserId: number;
  accessToken?: string;
  refreshToken?: string;
}