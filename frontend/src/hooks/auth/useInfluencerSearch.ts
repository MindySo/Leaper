import { useCallback, useEffect, useRef, useState } from 'react';
import { postSearch } from '../../api/search/service';
import { toRequestBody, type UiFilters } from '../../api/search/mapper';
import type { SearchResponse } from '../../api/search/type';

interface Options {
  auto?: boolean;
  initialFilters?: UiFilters;
}

export function useInfluencerSearch(options: Options = {}) {
  const { auto = false, initialFilters } = options;

  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [data, setData]       = useState<SearchResponse | null>(null);

  
  const lastFiltersRef = useRef<UiFilters | null>(initialFilters ?? null);
  const abortRef = useRef<AbortController | null>(null);

  const search = useCallback(async (filters: UiFilters) => {
    try {

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);

      const body = toRequestBody(filters);
      lastFiltersRef.current = filters;


      const res = await postSearch(body /*, controller.signal */);
      setData(res);
      return res;
    } catch (e: any) {

      if (e?.name === 'CanceledError' || e?.message === 'canceled') {
        return;
      }
      const msg = e?.response?.data?.message ?? e?.message ?? '검색 중 오류가 발생했습니다.';
      setError(msg);
      throw e;
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  }, []);

  const refresh = useCallback(() => {
    if (lastFiltersRef.current) {
      return search(lastFiltersRef.current);
    }
  }, [search]);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    lastFiltersRef.current = null;
  }, []);

  useEffect(() => {
    if (auto && initialFilters) {

      search(initialFilters);
    }
    return () => {

      if (abortRef.current) abortRef.current.abort();
    };
  }, [auto, initialFilters, search]);

  return {
    loading,
    error,
    data,
    search,   
    refresh, 
    reset,   
  };
}

export default useInfluencerSearch;
