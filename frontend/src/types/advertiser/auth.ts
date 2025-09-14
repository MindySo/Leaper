
export interface AdvertiserLoginBody {
  email: string;
  password: string;
}

export interface AdvertiserLoginResponse {
  accessToken: string;
  refreshToken?: string;
  advertiserId: number;

}