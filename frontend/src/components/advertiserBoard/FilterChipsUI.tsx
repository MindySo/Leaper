import { useEffect, useRef, useState } from 'react';
import '../../styles/features/Advertiser/FilterChipsUI.css';
import { useSearchFilters } from '../../hooks/search/useSearchFilters';

type PanelKey = null | 'platform' | 'size' | 'ad' | 'category';
type MetricType = 'followers' | 'subscribers' | 'neighbors';

interface FilterChipsUIProps {
  filters: ReturnType<typeof useSearchFilters>;
  onFilterChange: () => void;
}

export default function FilterChipsUI({ filters, onFilterChange }: FilterChipsUIProps) {
  const [open, setOpen] = useState<PanelKey>(null);
  const [selectedMetric, setSelectedMetric] = useState<MetricType>('followers');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [minCustom, setMinCustom] = useState('');
  const [maxCustom, setMaxCustom] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  const applyFilters = () => {
    onFilterChange();
    setOpen(null);
  };

  const resetFilters = () => {
    filters.clearAllFilters();
    onFilterChange();
    setOpen(null);
  };

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div className="fcu" ref={wrapRef}>
  
      <div className="fcu__chipRow">
        <button className={`chipXL ${open===null?'chipXL--active':''}`} onClick={() => setOpen(null)}>
          전체
        </button>
        <button className={`chipXL ${open==='platform'?'chipXL--active':''}`} onClick={() => setOpen(open==='platform'?null:'platform')}>
          플랫폼
        </button>
        <button className={`chipXL ${open==='size'?'chipXL--active':''}`} onClick={() => setOpen(open==='size'?null:'size')}>
          규모
        </button>
        <button className={`chipXL ${open==='ad'?'chipXL--active':''}`} onClick={() => setOpen(open==='ad'?null:'ad')}>
          광고형태
        </button>
        <button className={`chipXL ${open==='category'?'chipXL--active':''}`} onClick={() => setOpen(open==='category'?null:'category')}>
          카테고리
        </button>

        <button className="fcu__reset" type="button" onClick={resetFilters}>필터 초기화</button>
      </div>


      {open && (
        <div className="fcu__panel" role="dialog" aria-modal="false">
          {open === 'platform' && (
            <div className="fcu__grid">
              {[
                { name: '인스타그램', value: 'INSTAGRAM' },
                { name: '유튜브', value: 'YOUTUBE' },
                { name: '네이버블로그', value: 'NAVER_BLOG' }
              ].map((p) => (
                <button
                  key={p.value}
                  className={`chip ${filters.getFilterValue('platform') === p.value ? 'chip--active' : ''}`}
                  onClick={() => {
                    if (filters.getFilterValue('platform') === p.value) {
                      filters.removeFilter('platform');
                    } else {
                      filters.updateFilter('platform', p.value);
                    }
                  }}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}

          {open === 'size' && (
            <div className="panel__stack">
              <div className="panel__row">
                <span className="muted">지표</span>
                <div className="pillRow">
                  <span
                    className={`pill ${selectedMetric === 'followers' ? 'pill--active' : ''}`}
                    onClick={() => setSelectedMetric('followers')}
                    style={{ cursor: 'pointer' }}
                  >
                    팔로워수
                  </span>
                  <span
                    className={`pill ${selectedMetric === 'subscribers' ? 'pill--active' : ''}`}
                    onClick={() => setSelectedMetric('subscribers')}
                    style={{ cursor: 'pointer' }}
                  >
                    구독자수
                  </span>
                  <span
                    className={`pill ${selectedMetric === 'neighbors' ? 'pill--active' : ''}`}
                    onClick={() => setSelectedMetric('neighbors')}
                    style={{ cursor: 'pointer' }}
                  >
                    이웃수
                  </span>
                </div>
              </div>
              <div className="panel__row">
                <span className="muted">프리셋</span>
                <div className="chipRow">
                  {['1천','1만','10만','100만','1천만','직접입력(이상/이하)'].map((v) => {
                    const followerCounts = {
                      '1천': { min: 1000 },
                      '1만': { min: 10000 },
                      '10만': { min: 100000 },
                      '100만': { min: 1000000 },
                      '1천만': { min: 10000000 },
                      '직접입력(이상/이하)': { min: 0 }
                    };

                    return (
                      <button
                        key={v}
                        className={`chip ${filters.getFilterValue('minFollowers') === followerCounts[v as keyof typeof followerCounts]?.min ? 'chip--active' : ''}`}
                        onClick={() => {
                          if (v === '직접입력(이상/이하)') {
                            setShowCustomInput(true);
                          } else {
                            const counts = followerCounts[v as keyof typeof followerCounts];
                            if (counts) {
                              filters.updateFilter('minFollowers', counts.min);
                              setShowCustomInput(false);
                            }
                          }
                        }}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>

              {showCustomInput && (
                <div className="panel__row">
                  <span className="muted">직접입력</span>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="number"
                      placeholder="최소값"
                      value={minCustom}
                      onChange={(e) => setMinCustom(e.target.value)}
                      style={{ width: '80px', padding: '4px' }}
                    />
                    <span>~</span>
                    <input
                      type="number"
                      placeholder="최대값"
                      value={maxCustom}
                      onChange={(e) => setMaxCustom(e.target.value)}
                      style={{ width: '80px', padding: '4px' }}
                    />
                    <button
                      className="btn btn--primary"
                      style={{ fontSize: '12px', padding: '4px 8px' }}
                      onClick={() => {
                        if (minCustom) filters.updateFilter('minFollowers', parseInt(minCustom));
                        if (maxCustom) filters.updateFilter('maxFollowers', parseInt(maxCustom));
                      }}
                    >
                      적용
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {open === 'ad' && (
            <div className="chipRow">
              {[
                { name: '영상', value: 'VIDEO' },
                { name: '짧은영상(숏츠·릴스·클립)', value: 'SHORT_VIDEO' },
                { name: '게시물(카드)', value: 'POST' }
              ].map((ad) => (
                <button
                  key={ad.value}
                  className={`chip ${filters.getFilterValue('contentType') === ad.value ? 'chip--active' : ''}`}
                  onClick={() => {
                    if (filters.getFilterValue('contentType') === ad.value) {
                      filters.removeFilter('contentType');
                    } else {
                      filters.updateFilter('contentType', ad.value);
                    }
                  }}
                >
                  {ad.name}
                </button>
              ))}
            </div>
          )}

          {open === 'category' && (
            <div className="fcu__grid">
              {['생활','패션','뷰티','게임','여행','리뷰','교육','푸드'].map((c) => (
                <button
                  key={c}
                  className={`chip ${filters.getFilterValue('category') === c ? 'chip--active' : ''}`}
                  onClick={() => {
                    if (filters.getFilterValue('category') === c) {
                      filters.removeFilter('category');
                    } else {
                      filters.updateFilter('category', c);
                    }
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          <div className="fcu__panelFooter">
            <button className="btn btn--ghost" type="button" onClick={() => setOpen(null)}>닫기</button>
            <button className="btn btn--primary" type="button" onClick={applyFilters}>적용</button>
          </div>
        </div>
      )}
    </div>
  );
}
