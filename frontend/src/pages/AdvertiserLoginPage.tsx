import AdvertiserLogin from '../components/auth/advertiser/advertiserLogin';
import Header from "../components/common/Header/Header";

const AdvertiserLoginPage = () => {
  console.log("[AdvertiserLoginPage] mounted");
  return<>
  <Header/>
  <AdvertiserLogin />
  </> 
};

export default AdvertiserLoginPage;