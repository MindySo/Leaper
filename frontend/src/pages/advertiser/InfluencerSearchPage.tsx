
import React from 'react';
import SearchBarUI from "../../components/advertiserBoard/SearchBarUI";
import FilterChipsUI from "../../components/advertiserBoard/FilterChipsUI";
import InfluencerList from "../../components/advertiserBoard/InfluencerList"
import { useInfluencerSearch } from "../../hooks/search/useInfluencerSearch";
import { useSearchFilters } from "../../hooks/search/useSearchFilters";
import DashboardLayout from "../../components/layout/AdvertiserLayout";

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

    // 키워드가 있으면 포함, 없으면 전체 조회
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
