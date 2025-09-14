
export interface AdvertiserLoginBody {
  email: string;
  password: string;
}

export interface AdvertiserLoginResponse {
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