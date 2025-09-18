
import SearchBarUI from "../components/auth/advertiser/SearchBarUI";
import FilterChipsUI from "../components/auth/advertiser/FilterChipsUI";
import InfluencerList from "../components/auth/advertiser/InfluencerList"
import { useInfluencerSearch } from "../hooks/useInfluencerSearch";
import { useSearchFilters } from "../hooks/useSearchFilters";

export default function InfluencerSearchPage(){
  const search = useInfluencerSearch();
  const filters = useSearchFilters();

  const handleSearch = (keyword: string) => {
    const searchParams = {
      ...filters.selectedFilters,
      keyword: keyword.trim() || undefined
    };
    search.searchInfluencers(searchParams);
  };

  const handleFilterChange = () => {
    if (search.hasSearched) {
      search.searchInfluencers(filters.selectedFilters);
    }
  };

  return (
    <div style={{padding:'24px'}}>
      <SearchBarUI onSearch={handleSearch} />
      <FilterChipsUI
        filters={filters}
        onFilterChange={handleFilterChange}
      />
      <InfluencerList search={search} />
    </div>
  );
}
