import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UnlockDialog } from './components/badges';
import { CardDeck } from './components/CardDeck';
import { CheckInDialog } from './components/CheckInDialog';
import { DexPage, DexWidget } from './components/Dex';
import { FilterPanel } from './components/FilterPanel';
import { KiwiLogo, TypeIcon } from './components/icons';
import { KiwiBubble } from './components/KiwiBubble';
import { SceneBar } from './components/SceneBar';
import { MapView } from './components/MapView';
import { PlaceCard } from './components/PlaceCard';
import { setLang, type Lang } from './i18n';
import { navUrl } from './lib/places';
import { DEFAULT_FILTERS, useApp } from './state/AppState';
import { PLACE_TYPES, type PlaceLite } from './types';

type Tab = 'draw' | 'map' | 'dex';
const TABS: Tab[] = ['draw', 'map', 'dex'];

function useIsMobile() {
  const q = '(max-width: 899px)';
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
}

export default function App() {
  const { t, i18n } = useTranslation();
  const { loadError, current, select, filters, matchCount, user, setStatus, say } = useApp();
  const [tab, setTab] = useState<Tab>('draw');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [checkInFor, setCheckInFor] = useState<PlaceLite | null>(null);
  const isMobile = useIsMobile();
  const lang = (i18n.language === 'zh' ? 'zh' : 'en') as Lang;

  useEffect(() => {
    document.title = `${t('app.name')} - ${t('app.tagline')}`;
  }, [t, lang]);

  const mapVisible = tab === 'map' || (tab === 'draw' && !isMobile);
  const filterCount =
    filters.types.length +
    filters.regions.length +
    (filters.duration ? 1 : 0) +
    (filters.maxDistanceKm ? 1 : 0) +
    (filters.nearFirst ? 1 : 0) +
    (filters.tier !== DEFAULT_FILTERS.tier ? 1 : 0) +
    (filters.onlyUnvisited !== DEFAULT_FILTERS.onlyUnvisited ? 1 : 0);

  const showOnMap = (p: PlaceLite) => {
    select(p);
    setTab('map');
  };

  const langSwitch = (
    <div className="lang" role="group" aria-label={t('nav.language')}>
      {(['zh', 'en'] as Lang[]).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}>
          {l === 'zh' ? '中' : 'EN'}
        </button>
      ))}
    </div>
  );

  return (
    <div className="app" data-tab={tab}>
      <header className="topbar">
        <div className="brand">
          <KiwiLogo />
          <span>{t('app.name')}</span>
        </div>
        <nav className="top-nav">
          {TABS.map((k) => (
            <button key={k} type="button" className="nav-pill" aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
              {t(`nav.${k}`)}
            </button>
          ))}
        </nav>
        {langSwitch}
      </header>

      {loadError && <div className="error-banner">{t('common.error')}</div>}

      <div className="stage">
        {tab === 'draw' && (
          <section className="draw-panel">
            <KiwiBubble small={isMobile} />
            <button type="button" className="filter-btn" onClick={() => setFiltersOpen(true)}>
              <span className="filter-icons">
                {(filters.types.length ? filters.types : PLACE_TYPES).map((ty) => (
                  <TypeIcon key={ty} type={ty} size={14} />
                ))}
              </span>
              {t('filters.title')}
              {filterCount > 0 && <span className="badge">{filterCount}</span>}
              <span className="filter-count">{t('filters.matches', { count: matchCount })}</span>
            </button>
            <SceneBar />
            <CardDeck onCheckIn={() => current && setCheckInFor(current)} keyboard={tab === 'draw'} />
          </section>
        )}

        <main className="map-panel" hidden={!mapVisible}>
          <MapView active={mapVisible} />
          <div className="legend">
            {PLACE_TYPES.map((ty) => (
              <span key={ty}>
                <TypeIcon type={ty} size={13} /> {t(`types.${ty}`)}
              </span>
            ))}
          </div>
          {!isMobile && <DexWidget onOpen={() => setTab('dex')} />}
          {tab === 'map' && current && (
            <div className="map-card">
              <button type="button" className="close-x" aria-label={t('map.close')} onClick={() => select(null)}>
                ✕
              </button>
              <PlaceCard place={current} compact onCheckIn={() => setCheckInFor(current)} />
              <div className="map-card-actions">
                <a className="btn btn-small btn-go" href={navUrl(current)} target="_blank" rel="noopener noreferrer" onClick={() => say({ key: 'kiwi.go' })}>
                  {t('deck.go')}
                </a>
                {user.get(current.id)?.status !== 'visited' && (
                  <button
                    type="button"
                    className="btn btn-small btn-want"
                    aria-pressed={user.get(current.id)?.status === 'want'}
                    onClick={() => void setStatus(current, user.get(current.id)?.status === 'want' ? null : 'want')}
                  >
                    {user.get(current.id)?.status === 'want' ? '★ ' : ''}
                    {t('deck.want')}
                  </button>
                )}
              </div>
            </div>
          )}
        </main>

        {tab === 'dex' && <DexPage onShow={showOnMap} onEdit={setCheckInFor} />}
      </div>

      <nav className="bottom-nav">
        {TABS.map((k) => (
          <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
            {k === 'dex' ? `${t('nav.dexShort')} ${[...user.values()].filter((u) => u.status === 'visited').length}` : t(`nav.${k}`)}
          </button>
        ))}
      </nav>

      <FilterPanel open={filtersOpen} onClose={() => setFiltersOpen(false)} />
      <CheckInDialog place={checkInFor} onClose={() => setCheckInFor(null)} />
      <UnlockDialog />
    </div>
  );
}
