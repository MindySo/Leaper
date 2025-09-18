
import SearchBarUI from "../components/auth/advertiser/SearchBarUI";
import FilterChipsUI from "../components/auth/advertiser/FilterChipsUI";
import InfluencerList from "../components/auth/advertiser/InfluencerList"

export default function InfluencerSearchPage(){
  return (
    <div style={{padding:'24px'}}>
      <SearchBarUI />
      <FilterChipsUI/>
      <InfluencerList/>
    </div>
  );
}
