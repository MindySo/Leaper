
import apiClient from '../client';
import type { SearchRequest, SearchResponse } from '../search/type';

export async function postSearch(body: SearchRequest) {
  const token = localStorage.getItem('accessToken');

  const { data } = await apiClient.post<SearchResponse>(
    '/search',
    body,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );

  return data;
}
