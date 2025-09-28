import UnifiedSearchBar from "../../components/advertiserBoard/UnifiedSearchBar";
import InfluencerList from "../../components/advertiserBoard/InfluencerList"
import { useInfluencerSearch, type SearchParams } from "../../hooks/search/useInfluencerSearch";
import { useSearchFilters } from "../../hooks/search/useSearchFilters";
import DashboardLayout from "../../components/layout/AdvertiserLayout";
import { getCategoryCode } from "../../types/category";
import { useEffect } from "react";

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

    // 카테고리가 있으면 한글 → 영문 코드로 변환
    if (cleanedFilters.category) {
      const categoryCode = getCategoryCode(cleanedFilters.category as string);
      console.log('카테고리 변환:', cleanedFilters.category, '→', categoryCode);
      if (categoryCode) {
        cleanedFilters.category = categoryCode;
      }
    }

    // 키워드가 있으면 포함, 없으면 전체 조회 (성능을 위해 기본 50개 제한)
    const searchParams = {
      ...cleanedFilters,
      ...(keyword.trim() && { keyword: keyword.trim() }),
      limit: 50
    };

    console.log('검색 파라미터:', searchParams);
    search.searchInfluencers(searchParams);
  };

  const handleFilterChange = (updatedFilters?: Partial<SearchParams>) => {
    // 즉시 업데이트된 필터가 제공되면 사용, 없으면 현재 상태 사용
    const filtersToUse = updatedFilters ? { ...filters.selectedFilters, ...updatedFilters } : filters.selectedFilters;

    // 필터 변경시에도 같은 로직으로 검색 (카테고리 변환 포함)
    const cleanedFilters = Object.fromEntries(
      Object.entries(filtersToUse).filter(([_, value]) =>
        value !== undefined && value !== null && value !== ''
      )
    );

    // 카테고리가 있으면 한글 → 영문 코드로 변환
    if (cleanedFilters.category) {
      const categoryCode = getCategoryCode(cleanedFilters.category as string);
      console.log('카테고리 변경:', cleanedFilters.category, '→', categoryCode);
      if (categoryCode) {
        cleanedFilters.category = categoryCode;
      }
    }

    console.log('필터 변경 검색 파라미터:', cleanedFilters);
    search.searchInfluencers({ ...cleanedFilters, limit: 50 });
  };

  // 페이지 로드 시 전체 인플루언서 목록 자동 조회
  useEffect(() => {
    search.searchInfluencers({ limit: 50 });
  }, []);

  return (
    <DashboardLayout>
    <div style={{padding:'24px'}}>
      <UnifiedSearchBar
        onSearch={handleSearch}
        onFilterChange={handleFilterChange}
        filters={filters}
      />
      <InfluencerList search={search} />
    </div>
    </DashboardLayout>
  );
}
