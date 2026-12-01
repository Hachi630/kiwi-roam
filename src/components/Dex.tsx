import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../state/AppState';
import { typeChips } from '../theme/tokens';
import { PLACE_TYPES, type PlaceLite, type UserPlace } from '../types';
import { TypeIcon } from './icons';

function useDexStats() {
  const { index, user } = useApp();
  return useMemo(() => {
    const places = index?.places ?? [];
    const rows: { p: PlaceLite; u: UserPlace }[] = [];
    for (const u of user.values()) {
      const p = index?.byId.get(u.placeId);
      if (p) rows.push({ p, u });
    }
    const visited = rows.filter((r) => r.u.status === 'visited');
    visited.sort((a, b) => (b.u.visitedOn ?? '').localeCompare(a.u.visitedOn ?? ''));
    return {
      total: places.length,
      visited,
      want: rows.filter((r) => r.u.status === 'want'),
      skipped: rows.filter((r) => r.u.status === 'skip'),
      places,
    };
  }, [index, user]);
}

export function DexWidget({ onOpen }: { onOpen: () => void }) {
  const { t } = useTranslation();
  const { total, visited } = useDexStats();
  const pct = total ? Math.max((visited.length / total) * 100, visited.length ? 2 : 0) : 0;
  return (
    <button type="button" className="dex-widget" onClick={onOpen}>
      <div className="dex-widget-head">
        <span>{t('dex.title')}</span>
        <span className="dex-count">{t('dex.progress', { visited: visited.length, total })}</span>
      </div>
      <div className="bar">
        <div style={{ width: `${pct}%` }} />
      </div>
      <div className="dex-slots">
        {visited.slice(0, 3).map(({ p }) => (
          <span key={p.id} className="slot" style={{ background: typeChips[p.type].bg }} title={p.name}>
            <TypeIcon type={p.type} size={18} />
          </span>
        ))}
        {Array.from({ length: Math.max(0, 4 - Math.min(3, visited.length)) }, (_, i) => (
          <span key={i} className="slot empty">
            ?
          </span>
        ))}
      </div>
    </button>
  );
}

type Tab = 'visited' | 'want' | 'skipped';

export function DexPage({ onShow, onEdit }: { onShow: (p: PlaceLite) => void; onEdit: (p: PlaceLite) => void }) {
  const { t } = useTranslation();
  const { index, setStatus } = useApp();
  const stats = useDexStats();
  const [tab, setTab] = useState<Tab>('visited');

  const byType = PLACE_TYPES.map((ty) => ({
    ty,
    total: stats.places.filter((p) => p.type === ty).length,
    done: stats.visited.filter((r) => r.p.type === ty).length,
  }));
  const byRegion = Object.entries(index?.regions ?? {}).map(([slug, r]) => ({
    slug,
    name: r.name,
    total: stats.places.filter((p) => p.region === slug).length,
    done: stats.visited.filter((x) => x.p.region === slug).length,
  }));
  const list = stats[tab];

  return (
    <div className="dex-page">
      <header className="panel dex-hero">
        <h1>{t('dex.title')}</h1>
        <p>{t('dex.stats', { visited: stats.visited.length, want: stats.want.length })}</p>
        <div className="dex-grids">
          <div>
            <h3>{t('dex.byType')}</h3>
            {byType.map(({ ty, total, done }) => (
              <div key={ty} className="stat-row">
                <TypeIcon type={ty} />
                <span className="stat-label">{t(`types.${ty}`)}</span>
                <div className="bar small">
                  <div style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
                </div>
                <span className="stat-num">
                  {done}/{total}
                </span>
              </div>
            ))}
          </div>
          <div>
            <h3>{t('dex.byRegion')}</h3>
            {byRegion.map(({ slug, name, total, done }) => (
              <div key={slug} className="stat-row">
                <span className="stat-label">{name}</span>
                <div className="bar small">
                  <div style={{ width: total ? `${(done / total) * 100}%` : 0 }} />
                </div>
                <span className="stat-num">
                  {done}/{total}
                </span>
              </div>
            ))}
          </div>
        </div>
      </header>

      <div className="seg" role="tablist">
        {(['visited', 'want', 'skipped'] as Tab[]).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
            {t(`dex.${k}`)} <span className="seg-n">{stats[k].length}</span>
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <p className="panel empty-note">{t(`dex.empty_${tab}`)}</p>
      ) : (
        <ul className="dex-list">
          {list.map(({ p, u }) => (
            <li key={p.id} className="panel dex-item">
              <span className="slot" style={{ background: typeChips[p.type].bg }}>
                <TypeIcon type={p.type} size={18} />
              </span>
              <div className="dex-item-body">
                <div className="dex-item-name">{p.name}</div>
                <div className="dex-item-meta">
                  {index?.regions[p.region]?.name}
                  {u.visitedOn && ` · ${u.visitedOn}`}
                  {u.rating && ` · ${'★'.repeat(u.rating)}`}
                </div>
                {u.note && <p className="dex-note">{u.note}</p>}
              </div>
              <div className="dex-item-actions">
                <button type="button" className="link-btn" onClick={() => onShow(p)}>
                  {t('dex.show')}
                </button>
                {tab === 'visited' && (
                  <button type="button" className="link-btn" onClick={() => onEdit(p)}>
                    {t('deck.editCheckIn')}
                  </button>
                )}
                {tab === 'want' && (
                  <button type="button" className="link-btn" onClick={() => onEdit(p)}>
                    {t('deck.checkIn')}
                  </button>
                )}
                {tab !== 'visited' && (
                  <button type="button" className="link-btn subtle" onClick={() => void setStatus(p, null)}>
                    {tab === 'skipped' ? t('dex.restore') : '✕'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
