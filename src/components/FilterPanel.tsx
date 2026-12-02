import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CITIES } from '../config/cities';
import type { Tier } from '../lib/draw';
import { DEFAULT_FILTERS, useApp, type DurationKey } from '../state/AppState';
import { PLACE_TYPES } from '../types';
import { TypeIcon } from './icons';

const DURATIONS: DurationKey[] = ['short', 'half', 'day', 'multi'];
const DISTANCES = [10, 30, 100, 300];
const TIERS: Tier[] = ['top', 'rec', 'all'];

type Props = { open: boolean; onClose: () => void };

export function FilterPanel({ open, onClose }: Props) {
  const { t } = useTranslation();
  const { index, filters, setFilters, origin, setOrigin, matchCount } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const [locating, setLocating] = useState(false);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const locate = () => {
    if (!navigator.geolocation) {
      setDenied(true);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setDenied(false);
        setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'gps', kind: 'gps' });
      },
      () => {
        setLocating(false);
        setDenied(true);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
    );
  };

  const regions = Object.entries(index?.regions ?? {});

  return (
    <dialog ref={ref} className="dialog filters" onClose={onClose} onCancel={onClose}>
      <h2>{t('filters.title')}</h2>

      <section>
        <h3>{t('filters.tier')}</h3>
        <div className="pill-row">
          {TIERS.map((tier) => (
            <button
              key={tier}
              type="button"
              className="pill"
              aria-pressed={filters.tier === tier}
              onClick={() => setFilters({ ...filters, tier })}
            >
              {t(`filters.tier_${tier}`)}
            </button>
          ))}
        </div>
        <p className="hint">{t(`filters.tier_${filters.tier}_hint`)}</p>
      </section>

      <section>
        <h3>{t('filters.types')}</h3>
        <div className="pill-row">
          <button type="button" className="pill" aria-pressed={filters.types.length === 0} onClick={() => setFilters({ ...filters, types: [] })}>
            {t('filters.all')}
          </button>
          {PLACE_TYPES.map((ty) => (
            <button
              key={ty}
              type="button"
              className="pill"
              aria-pressed={filters.types.includes(ty)}
              onClick={() => setFilters({ ...filters, types: toggle(filters.types, ty) })}
            >
              <TypeIcon type={ty} size={14} /> {t(`types.${ty}`)}
            </button>
          ))}
        </div>
      </section>

      {regions.length > 1 && (
        <section>
          <h3>{t('filters.regions')}</h3>
          <div className="pill-row">
            <button type="button" className="pill" aria-pressed={filters.regions.length === 0} onClick={() => setFilters({ ...filters, regions: [] })}>
              {t('filters.all')}
            </button>
            {regions.map(([slug, r]) => (
              <button
                key={slug}
                type="button"
                className="pill"
                aria-pressed={filters.regions.includes(slug)}
                onClick={() => setFilters({ ...filters, regions: toggle(filters.regions, slug) })}
              >
                {r.name}
              </button>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3>{t('filters.duration')}</h3>
        <div className="pill-row">
          <button type="button" className="pill" aria-pressed={!filters.duration} onClick={() => setFilters({ ...filters, duration: undefined })}>
            {t('filters.anyDuration')}
          </button>
          {DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              className="pill"
              aria-pressed={filters.duration === d}
              onClick={() => setFilters({ ...filters, duration: filters.duration === d ? undefined : d })}
            >
              {t(d === 'day' ? 'duration.day_bucket' : `duration.${d}`)}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h3>{t('filters.origin')}</h3>
        <div className="origin-row">
          <button type="button" className="pill" aria-pressed={origin?.kind === 'gps'} onClick={locate} disabled={locating}>
            📍 {locating ? t('filters.locating') : origin?.kind === 'gps' ? t('filters.myLocation') : t('filters.useLocation')}
          </button>
          <select
            aria-label={t('filters.pickCity')}
            value={origin?.kind === 'city' ? origin.label : ''}
            onChange={(e) => {
              const c = CITIES.find((x) => x.name === e.target.value);
              setOrigin(c ? { lat: c.lat, lng: c.lng, label: c.name, kind: 'city' } : undefined);
            }}
          >
            <option value="">{t('filters.pickCity')}</option>
            {CITIES.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        {denied && <p className="note">{t('filters.locationDenied')}</p>}
      </section>

      <section>
        <h3>{t('filters.distance')}</h3>
        <div className="pill-row">
          <button type="button" className="pill" aria-pressed={filters.maxDistanceKm == null} onClick={() => setFilters({ ...filters, maxDistanceKm: undefined })}>
            {t('filters.anyDistance')}
          </button>
          {DISTANCES.map((km) => (
            <button
              key={km}
              type="button"
              className="pill"
              disabled={!origin}
              aria-pressed={filters.maxDistanceKm === km}
              onClick={() => setFilters({ ...filters, maxDistanceKm: km })}
            >
              {t('filters.withinKm', { count: km })}
            </button>
          ))}
        </div>
      </section>

      <section className="toggles">
        <label className="toggle">
          <input type="checkbox" checked={filters.onlyUnvisited} onChange={(e) => setFilters({ ...filters, onlyUnvisited: e.target.checked })} />
          <span>{t('filters.onlyUnvisited')}</span>
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={filters.nearFirst}
            disabled={!origin}
            onChange={(e) => setFilters({ ...filters, nearFirst: e.target.checked })}
          />
          <span>{t('filters.nearFirst')}</span>
        </label>
      </section>

      <div className="dialog-actions">
        <button type="button" className="btn btn-small btn-white" onClick={() => setFilters(DEFAULT_FILTERS)}>
          {t('filters.reset')}
        </button>
        <span className="match-count">{t('filters.matches', { count: matchCount })}</span>
        <button type="button" className="btn btn-small btn-go" onClick={onClose}>
          {t('filters.done')}
        </button>
      </div>
    </dialog>
  );
}
