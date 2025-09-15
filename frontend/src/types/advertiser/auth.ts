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
  companyEmail: string;
  openingDate: string;          
  companyProfileImage: File | null;
}

export interface AdvertiserMe{
    advertiserId: number;
  brandName: string;
  companyName: string;
  companyProfileImageUrl: string | null;
  representativeName: string;
  business_reg_no: string;
  opening_date: string;
}

