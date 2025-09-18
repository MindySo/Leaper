import { useEffect, useRef, useState } from 'react';
import '../../../styles/features/Advertiser/FilterChipsUI.css';

type PanelKey = null | 'platform' | 'size' | 'ad' | 'category';

export default function FilterChipsUI() {
  const [open, setOpen] = useState<PanelKey>(null);
  const wrapRef = useRef<HTMLDivElement>(null);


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

        <button className="fcu__reset" type="button" onClick={() => setOpen(null)}>필터 초기화</button>
      </div>


      {open && (
        <div className="fcu__panel" role="dialog" aria-modal="false">
          {open === 'platform' && (
            <div className="fcu__grid">
              {['인스타그램','유튜브','네이버블로그'].map((p) => (
                <button key={p} className="chip">{p}</button>
              ))}
            </div>
          )}

          {open === 'size' && (
            <div className="panel__stack">
              <div className="panel__row">
                <span className="muted">지표</span>
                <div className="pillRow">
                  <span className="pill pill--active">팔로워수</span>
                  <span className="pill">구독자수</span>
                  <span className="pill">이웃수</span>
                </div>
              </div>
              <div className="panel__row">
                <span className="muted">프리셋</span>
                <div className="chipRow">
                  {['1천','1만','10만','100만','1천만','직접입력(이상/이하)'].map((v) => (
                    <button key={v} className="chip">{v}</button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {open === 'ad' && (
            <div className="chipRow">
              <button className="chip">영상</button>
              <button className="chip">짧은영상(숏츠·릴스·클립)</button>
              <button className="chip">게시물(카드)</button>
            </div>
          )}

          {open === 'category' && (
            <div className="fcu__grid">
              {['생활','패션','뷰티','게임','여행','리뷰','교육','푸드'].map((c) => (
                <button key={c} className="chip">{c}</button>
              ))}
            </div>
          )}

          <div className="fcu__panelFooter">
            <button className="btn btn--ghost" type="button" onClick={() => setOpen(null)}>닫기</button>
            <button className="btn btn--primary" type="button" onClick={() => setOpen(null)}>적용</button>
          </div>
        </div>
      )}
    </div>
  );
}
