import '../../styles/features/Advertiser/SearchBarUI.css';
import { useSearchBar } from '../../hooks/search/useSearchBar';

interface SearchBarUIProps {
  onSearch: (keyword: string) => void;
}

export default function SearchBarUI({ onSearch }: SearchBarUIProps) {
  const { keyword, updateKeyword, hasKeyword } = useSearchBar();

  const handleSearch = () => {
    if (hasKeyword()) {
      onSearch(keyword);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <div className="sb">
      <div className="sb__wrap">
        <span className="sb__icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path d="M21 21l-4.3-4.3m1.3-5.2a7 7 0 11-14 0 7 7 0 0114 0z" stroke="currentColor" fill="none" strokeWidth="2"/>
          </svg>
        </span>

        <input
          className="sb__input"
          placeholder="인플루언서를 입력하세요 (닉네임/계정/채널명)"
          value={keyword}
          onChange={(e) => updateKeyword(e.target.value)}
          onKeyPress={handleKeyPress}
        />

        <button className="sb__submit" type="button" onClick={handleSearch}>검색</button>
      </div>
    </div>
  );
}
