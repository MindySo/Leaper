import { useState } from 'react';

export function useSearchBar() {
  const [keyword, setKeyword] = useState('');

  const updateKeyword = (value: string) => {
    setKeyword(value);
  };

  const clearKeyword = () => {
    setKeyword('');
  };

  const hasKeyword = () => {
    return keyword.trim().length > 0;
  };

  return {
    keyword,
    updateKeyword,
    clearKeyword,
    hasKeyword
  };
}