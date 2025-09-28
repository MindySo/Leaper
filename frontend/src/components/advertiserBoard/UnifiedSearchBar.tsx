import { useState, useRef, useEffect } from 'react';
import '../../styles/features/Advertiser/UnifiedSearchBar.css';
import { useSearchBar } from '../../hooks/search/useSearchBar';
import { useSearchFilters } from '../../hooks/search/useSearchFilters';
import { CATEGORIES } from '../../types/category';

type ActiveSection = null | 'keyword' | 'platform' | 'size' | 'ad' | 'category';

interface UnifiedSearchBarProps {
  onSearch: (keyword: string) => void;
  onFilterChange: (updatedFilters?: any) => void;
  filters: ReturnType<typeof useSearchFilters>;
}

export default function UnifiedSearchBar({ onSearch, onFilterChange, filters }: UnifiedSearchBarProps) {
  const [activeSection, setActiveSection] = useState<ActiveSection>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const { keyword, updateKeyword } = useSearchBar();

  const handleSearch = () => {
    console.log('키워드 검색:', keyword);
    console.log('현재 필터 상태:', filters.selectedFilters);
    onSearch(keyword);
    setActiveSection(null);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setActiveSection(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveSection(null);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const getDisplayText = (section: 'platform' | 'size' | 'ad' | 'category') => {
    const value = filters.getFilterValue(
      section === 'size' ? 'minFollowers' :
      section === 'platform' ? 'platform' :
      section === 'ad' ? 'contentType' :
      'category'
    );

    if (section === 'platform') {
      const platformMap: Record<string, string> = {
        'INSTAGRAM': '인스타그램',
        'YOUTUBE': '유튜브',
        'NAVER': '네이버블로그'
      };
      return value ? platformMap[value as string] || value : '플랫폼';
    }

    if (section === 'size') {
      if (value) {
        const sizeMap: Record<number, string> = {
          10000: '1만+',
          100000: '10만+',
          1000000: '100만+',
          10000000: '1천만+'
        };
        return sizeMap[value as number] || `${value}+`;
      }
      return '규모';
    }

    if (section === 'ad') {
      const adMap: Record<string, string> = {
        'VIDEO_LONG': '영상',
        'VIDEO_SHORT': '짧은영상',
        'POST': '게시물'
      };
      return value ? adMap[value as string] || value : '광고형태';
    }

    if (section === 'category') {
      return value || '카테고리';
    }

    return '';
  };

  const resetFilters = () => {
    filters.clearAllFilters();
    setActiveSection(null);
    onFilterChange({});
  };

  return (
    <div className="usb" ref={wrapRef}>
      <div className="usb__container">
        {/* 검색바 섹션들 */}
        <div className="usb__sections">
          {/* 키워드 섹션 */}
          <div
            className={`usb__section`}
          >
            <div className="usb__section-label">키워드</div>
            <input
              className="usb__section-input"
              placeholder="인플루언서 검색"
              value={keyword}
              onChange={(e) => updateKeyword(e.target.value)}
              onKeyDown={handleKeyPress}
            />
          </div>

          <div className="usb__divider"></div>

          {/* 플랫폼 섹션 */}
          <div
            className={`usb__section ${activeSection === 'platform' ? 'usb__section--active' : ''}`}
            onClick={() => setActiveSection(activeSection === 'platform' ? null : 'platform')}
          >
            <div className="usb__section-label">플랫폼</div>
            <div className="usb__section-value">{getDisplayText('platform')}</div>
          </div>

          <div className="usb__divider"></div>

          {/* 규모 섹션 */}
          <div
            className={`usb__section ${activeSection === 'size' ? 'usb__section--active' : ''}`}
            onClick={() => setActiveSection(activeSection === 'size' ? null : 'size')}
          >
            <div className="usb__section-label">규모</div>
            <div className="usb__section-value">{getDisplayText('size')}</div>
          </div>

          <div className="usb__divider"></div>

          {/* 광고형태 섹션 */}
          <div
            className={`usb__section ${activeSection === 'ad' ? 'usb__section--active' : ''}`}
            onClick={() => setActiveSection(activeSection === 'ad' ? null : 'ad')}
          >
            <div className="usb__section-label">광고형태</div>
            <div className="usb__section-value">{getDisplayText('ad')}</div>
          </div>

          <div className="usb__divider"></div>

          {/* 카테고리 섹션 */}
          <div
            className={`usb__section ${activeSection === 'category' ? 'usb__section--active' : ''}`}
            onClick={() => setActiveSection(activeSection === 'category' ? null : 'category')}
          >
            <div className="usb__section-label">카테고리</div>
            <div className="usb__section-value">{getDisplayText('category')}</div>
          </div>
        </div>

        {/* 검색 버튼 */}
        <button className="usb__search-btn" onClick={handleSearch}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M21 21l-4.3-4.3m1.3-5.2a7 7 0 11-14 0 7 7 0 0114 0z" stroke="currentColor" strokeWidth="2"/>
          </svg>
        </button>
      </div>

      {/* 필터 패널들 */}
      {activeSection && activeSection !== 'keyword' && (
        <div className="usb__panel">
          <button className="usb__panel-close" onClick={() => setActiveSection(null)}>×</button>

          {activeSection === 'platform' && (
            <div className="usb__panel-content">
              <div className="usb__panel-title">플랫폼 선택</div>
              <div className="usb__options">
                {[
                  { name: '인스타그램', value: 'INSTAGRAM' },
                  { name: '유튜브', value: 'YOUTUBE' },
                  { name: '네이버블로그', value: 'NAVER' }
                ].map((platform) => (
                  <button
                    key={platform.value}
                    className={`usb__option ${filters.getFilterValue('platform') === platform.value ? 'usb__option--active' : ''}`}
                    onClick={() => {
                      let updatedFilters;
                      if (filters.getFilterValue('platform') === platform.value) {
                        filters.removeFilter('platform');
                        updatedFilters = { platform: undefined };
                      } else {
                        filters.updateFilter('platform', platform.value);
                        updatedFilters = { platform: platform.value };
                      }
                      console.log('플랫폼 필터 변경:', platform.value);
                      setActiveSection(null);
                      onFilterChange(updatedFilters);
                    }}
                  >
                    {platform.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'size' && (
            <div className="usb__panel-content">
              <div className="usb__panel-title">팔로워 규모</div>
              <div className="usb__options">
                {['1만','10만','100만','1천만'].map((v) => {
                  const followerCounts = {
                    '1만': 10000,
                    '10만': 100000,
                    '100만': 1000000,
                    '1천만': 10000000,
                  };
                  const count = followerCounts[v as keyof typeof followerCounts];

                  return (
                    <button
                      key={v}
                      className={`usb__option ${filters.getFilterValue('minFollowers') === count ? 'usb__option--active' : ''}`}
                      onClick={() => {
                        filters.updateFilter('minFollowers', count);
                        setActiveSection(null);
                        onFilterChange({ minFollowers: count });
                      }}
                    >
                      {v}+
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeSection === 'ad' && (
            <div className="usb__panel-content">
              <div className="usb__panel-title">광고형태 선택</div>
              <div className="usb__options">
                {[
                  { name: '영상', value: 'VIDEO_LONG' },
                  { name: '짧은영상(숏츠·릴스·클립)', value: 'VIDEO_SHORT' },
                  { name: '게시물(카드)', value: 'POST' }
                ].map((ad) => (
                  <button
                    key={ad.value}
                    className={`usb__option ${filters.getFilterValue('contentType') === ad.value ? 'usb__option--active' : ''}`}
                    onClick={() => {
                      let updatedFilters;
                      if (filters.getFilterValue('contentType') === ad.value) {
                        filters.removeFilter('contentType');
                        updatedFilters = { contentType: undefined };
                      } else {
                        filters.updateFilter('contentType', ad.value);
                        updatedFilters = { contentType: ad.value };
                      }
                      setActiveSection(null);
                      onFilterChange(updatedFilters);
                    }}
                  >
                    {ad.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'category' && (
            <div className="usb__panel-content">
              <div className="usb__panel-title">카테고리 선택</div>
              <div className="usb__options">
                {CATEGORIES.map((category) => (
                  <button
                    key={category.code}
                    className={`usb__option ${filters.getFilterValue('category') === category.name ? 'usb__option--active' : ''}`}
                    onClick={() => {
                      let updatedFilters;
                      if (filters.getFilterValue('category') === category.name) {
                        filters.removeFilter('category');
                        updatedFilters = { category: undefined };
                      } else {
                        filters.updateFilter('category', category.name);
                        updatedFilters = { category: category.name };
                      }
                      setActiveSection(null);
                      onFilterChange(updatedFilters);
                    }}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ padding: '16px 32px', display: 'flex', justifyContent: 'flex-end' }}>
            <button className="usb__reset-btn" onClick={resetFilters}>
              초기화
            </button>
          </div>
        </div>
      )}
    </div>
  );
}