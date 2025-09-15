import React from 'react';
import AdvertiserLogin from '../components/advertiserauth/advertiserLogin';
import Header from "../components/common/Header/Header";

const AdvertiserLoginPage = () => {
  console.log("[AdvertiserLoginPage] mounted");
  return<>
  <Header/>
  <AdvertiserLogin />
  </> 
};

export default AdvertiserLoginPage;