import { useState } from 'react';
import { type SearchParams } from './useInfluencerSearch';

export function useSearchFilters() {
  const [selectedFilters, setSelectedFilters] = useState<SearchParams>({});

  const updateFilter = (filterType: keyof SearchParams, value: string | number) => {
    setSelectedFilters((prev: SearchParams) => ({
      ...prev,
      [filterType]: value
    }));
  };

  const removeFilter = (filterType: keyof SearchParams) => {
    setSelectedFilters((prev: SearchParams) => {
      const { [filterType]: removed, ...rest } = prev;
      return rest;
    });
  };

  const clearAllFilters = () => {
    setSelectedFilters({});
  };

  const getFilterValue = (filterType: keyof SearchParams) => {
    return selectedFilters[filterType];
  };

  const hasActiveFilters = () => {
    return Object.keys(selectedFilters).length > 0;
  };

  return {
    selectedFilters,
    updateFilter,
    removeFilter,
    clearAllFilters,
    getFilterValue,
    hasActiveFilters
  };
}