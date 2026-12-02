import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BackupPanel } from './BackupPanel';
import { ANIMALS } from '../config/animals';
import { tierName } from '../lib/achievements';
import { useApp } from '../state/AppState';
import { formatPct, useExplored } from '../state/useExplored';
import { typeChips } from '../theme/tokens';
import { PLACE_TYPES, type PlaceLite, type UserPlace } from '../types';
import { AnimalArt } from './animals';
import { badgeGoal, Medal } from './badges';
import { KiwiBird, TypeIcon } from './icons';
import { REGION_NAMES, SouvenirArt, SOUVENIRS } from './souvenirs';
import { ShareButton } from './ShareButton';
import { Stamp } from './stamps';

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
type View = 'passport' | 'shelf' | 'places' | 'animals' | 'badges';
type PageProps = { onShow: (p: PlaceLite) => void; onEdit: (p: PlaceLite) => void };

export function DexPage(props: PageProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<View>('passport');
  return (
    <div className="dex-page">
      <div className="seg dex-tabs" role="tablist">
        {(['passport', 'shelf', 'places', 'animals', 'badges'] as View[]).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)}>
            {t(`dex.tab_${v}`)}
          </button>
        ))}
      </div>
      {view === 'passport' && <PassportView onShow={props.onShow} />}
      {view === 'shelf' && <ShelfView />}
      {view === 'places' && <PlacesView {...props} />}
      {view === 'animals' && <AnimalsView />}
      {view === 'badges' && <BadgesView />}
      <BackupPanel />
    </div>
  );
}

function PassportView({ onShow }: { onShow: (p: PlaceLite) => void }) {
  const { t } = useTranslation();
  const { index, outfit } = useApp();
  const { visited } = useDexStats();
  const explored = useExplored();
  const regions = Object.entries(index?.regions ?? {});
  const byRegion = regions
    .map(([slug, r]) => ({ slug, name: r.name, stamps: visited.filter((v) => v.p.region === slug) }))
    .filter((r) => r.stamps.length);
  const unvisited = regions.filter(([slug]) => !byRegion.some((r) => r.slug === slug));
  return (
    <>
      <header className="panel passport-cover">
        <KiwiBird size={72} outfit={outfit} />
        <div>
          <h1>{t('passport.title')}</h1>
          <p>
            {t('passport.stats', { stamps: visited.length, regions: byRegion.length })}
            {explored && ` · ${t('map.explored', { pct: formatPct(explored.pct) })}`}
          </p>
        </div>
        <ShareButton className="btn btn-small btn-want passport-share" />
      </header>
      {byRegion.length === 0 && <p className="panel empty-note">{t('passport.empty')}</p>}
      {byRegion.map((r) => (
        <section key={r.slug} className="panel passport-page">
          <h2>
            {r.name} <span className="seg-n">{r.stamps.length}</span>
          </h2>
          <div className="stamp-grid">
            {r.stamps.map(({ p, u }) => (
              <button key={p.id} type="button" className="stamp-btn" onClick={() => onShow(p)} title={p.name}>
                <Stamp id={p.id} name={p.name} type={p.type} date={u.visitedOn} size={112} />
              </button>
            ))}
          </div>
        </section>
      ))}
      {unvisited.length > 0 && byRegion.length > 0 && (
        <p className="passport-more">
          {t('passport.more', { n: unvisited.length })} {unvisited.map(([, r]) => r.name).join(' · ')}
        </p>
      )}
    </>
  );
}

function AnimalsView() {
  const { t } = useTranslation();
  const { met } = useApp();
  return (
    <>
      <header className="panel dex-hero">
        <h1>{t('dex.tab_animals')}</h1>
        <p>{t('dex.animalsMet', { met: met.size, total: ANIMALS.length })}</p>
        <div className="bar">
          <div style={{ width: `${(met.size / ANIMALS.length) * 100}%` }} />
        </div>
      </header>
      <ul className="animal-grid">
        {ANIMALS.map((a) => {
          const got = met.has(a.id);
          return (
            <li key={a.id} className={got ? 'panel animal-card' : 'panel animal-card locked'}>
              <span className={`rarity-pill ${a.rarity}`}>{t(`rarity.${a.rarity}`)}</span>
              <AnimalArt id={a.id} size={84} locked={!got} />
              <b className="animal-mi">{got ? a.mi : '???'}</b>
              <span className="animal-name">{got ? t(`animals.${a.id}.name`) : ''}</span>
              <p>{got ? t(`animals.${a.id}.fact`) : t(`animals.${a.id}.hint`)}</p>
            </li>
          );
        })}
      </ul>
      <p className="credit">{t('wildlife.credit')}</p>
    </>
  );
}

function BadgesView() {
  const { t } = useTranslation();
  const { badges } = useApp();
  const earned = badges.reduce((n, b) => n + b.level, 0);
  return (
    <>
      <header className="panel dex-hero">
        <h1>{t('dex.tab_badges')}</h1>
        <p>{t('dex.badgesEarned', { n: earned })}</p>
      </header>
      <ul className="badge-grid">
        {badges.map((b) => {
          const goal = badgeGoal(b);
          const tier = tierName(b.def, b.level);
          return (
            <li key={b.def.id} className={b.level ? 'panel badge-card' : 'panel badge-card locked'}>
              <Medal state={b} />
              <div className="badge-body">
                <b>
                  {t(`badges.${b.def.id}.name`)}
                  {tier && <span className={`rarity-pill tier-${tier}`}>{t(`tiers.${tier}`)}</span>}
                </b>
                <span>{t(`badges.${b.def.id}.desc`, { n: goal })}</span>
                <div className="bar small">
                  <div style={{ width: `${Math.min(1, b.progress / goal) * 100}%` }} />
                </div>
                <span className="badge-next">
                  {b.next != null ? t('dex.badgeNext', { progress: b.progress, next: b.next }) : t('dex.badgeMax')}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function PlacesView({ onShow, onEdit }: PageProps) {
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
    <>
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
    </>
  );
}

function ShelfView() {
  const { t } = useTranslation();
  const { visited } = useDexStats();
  const got = new Set(visited.map((v) => v.p.region));
  const slugs = Object.keys(SOUVENIRS);
  const rows: string[][] = [];
  for (let i = 0; i < slugs.length; i += 4) rows.push(slugs.slice(i, i + 4));
  return (
    <section className="panel shelf-panel">
      <header className="shelf-head">
        <h2>{t('shelf.title')}</h2>
        <span className="seg-n">{t('shelf.count', { n: slugs.filter((s) => got.has(s)).length, total: slugs.length })}</span>
      </header>
      <p className="shelf-hint">{t('shelf.hint')}</p>
      <div className="shelf">
        {rows.map((row) => (
          <div key={row[0]} className="shelf-row">
            {row.map((slug) => {
              const has = got.has(slug);
              return (
                <div
                  key={slug}
                  className={has ? 'shelf-slot' : 'shelf-slot locked'}
                  title={has ? t(`souvenirs.${slug}.desc`) : t('shelf.locked', { region: REGION_NAMES[slug] })}
                >
                  <SouvenirArt region={slug} size={56} locked={!has} />
                  <b>{has ? t(`souvenirs.${slug}.name`) : '?'}</b>
                  <span>{REGION_NAMES[slug]}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
