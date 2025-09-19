
import SearchBarUI from "../components/auth/advertiser/SearchBarUI";
import FilterChipsUI from "../components/auth/advertiser/FilterChipsUI";
import InfluencerList from "../components/auth/advertiser/InfluencerList"
import { useInfluencerSearch } from "../hooks/useInfluencerSearch";
import { useSearchFilters } from "../hooks/useSearchFilters";
import DashboardLayout from "../layout/advertiser/AdvertiserLayout";

export default function InfluencerSearchPage(){
  const search = useInfluencerSearch();
  const filters = useSearchFilters();

  const handleSearch = (keyword: string) => {
    // 필터에서 undefined나 빈 값 제거
    const cleanedFilters = Object.fromEntries(
      Object.entries(filters.selectedFilters).filter(([_, value]) =>
        value !== undefined && value !== null && value !== ''
      )
    );

    const searchParams = {
      ...cleanedFilters,
      ...(keyword.trim() && { keyword: keyword.trim() })
    };

    console.log('검색 파라미터:', searchParams);
    search.searchInfluencers(searchParams);
  };

  const handleFilterChange = () => {
    if (search.hasSearched) {
      search.searchInfluencers(filters.selectedFilters);
    }
  };

  return (
    <DashboardLayout>
    <div style={{padding:'24px'}}>
      <SearchBarUI onSearch={handleSearch} />
      <FilterChipsUI
        filters={filters}
        onFilterChange={handleFilterChange}
      />
      <InfluencerList search={search} />
    </div>
    </DashboardLayout>
  );
}
