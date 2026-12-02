import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ANIMAL_BY_ID } from '../config/animals';
import { haversineKm } from '../lib/draw';
import { formatDuration, formatKm } from '../lib/format';
import { loadPlace, mapsUrl } from '../lib/places';
import { useApp } from '../state/AppState';
import { typeChips } from '../theme/tokens';
import type { Place, PlaceLite, WhyReason } from '../types';
import { AnimalArt } from './animals';
import { PlaceCover } from './PlaceCover';

type Props = {
  place: PlaceLite;
  sticker?: boolean;
  compact?: boolean;
  onCheckIn: () => void;
};

export function PlaceCard({ place, sticker, compact, onCheckIn }: Props) {
  const { t } = useTranslation();
  const { index, origin, user, setStatus, say } = useApp();
  const [detail, setDetail] = useState<Place | undefined>();
  const up = user.get(place.id);

  useEffect(() => {
    let alive = true;
    setDetail(undefined);
    loadPlace(place)
      .then((d) => alive && setDetail(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [place]);

  const chip = typeChips[place.type];
  const regionName = index?.regions[place.region]?.name ?? place.region;
  const km = origin ? formatKm(haversineKm(origin, place)) : null;

  return (
    <article className={compact ? 'place-card compact' : 'place-card'}>
      {!compact && <PlaceCover place={place} detail={detail} />}
      {sticker && <div className="sticker">{t('deck.drawn')}</div>}
      <div className="place-body">
        <h2 className="place-name">{place.name}</h2>
        <div className="chips">
          <span className="chip" style={{ background: chip.bg, color: chip.fg }}>
            {t(`types.${place.type}`)}
          </span>
          {place.durationMin != null && (
            <span className="chip chip-time">{formatDuration(t, place.durationMin)}</span>
          )}
          {detail?.difficulty && <span className="chip chip-diff">{t(`difficulty.${detail.difficulty}`)}</span>}
          <span className="chip chip-region">
            {regionName}
            {km != null && ` · ${t('distance.km', { count: km })}`}
          </span>
        </div>
        {detail?.why?.length ? <WhyBox why={detail.why} /> : null}
        {detail?.summary ? (
          <p className="summary">{detail.summary}</p>
        ) : detail?.wiki ? (
          <div className="wiki">
            <p className="summary" lang="en">
              {detail.wiki.text}
            </p>
            <a className="wiki-src" href={detail.wiki.url} target="_blank" rel="noopener noreferrer">
              {t('deck.wikipedia')} ↗
            </a>
          </div>
        ) : null}
        {detail?.highlights?.length ? (
          <p className="highlights">
            <b>{t('deck.highlights')}</b> {detail.highlights.join(' · ')}
          </p>
        ) : null}
        {detail?.wildlife?.length ? (
          <div className="wildlife" title={t('wildlife.credit')}>
            <b>{t('wildlife.mightMeet')}</b>
            {detail.wildlife.slice(0, 4).map((id) => (
              <span key={id} className="wildlife-chip">
                <AnimalArt id={id} size={22} />
                {ANIMAL_BY_ID.get(id)?.mi ?? id}
              </span>
            ))}
          </div>
        ) : null}
        <div className="card-links">
          {up?.status === 'visited' ? (
            <button type="button" className="link-btn visited" onClick={onCheckIn}>
              {'★'.repeat(up.rating ?? 0)} {t('deck.visitedOn', { date: up.visitedOn ?? '' })}
            </button>
          ) : (
            <button type="button" className="link-btn" onClick={onCheckIn}>
              {t('deck.checkIn')}
            </button>
          )}
          {detail?.source === 'doc' && detail.sourceUrl ? (
            <a href={detail.sourceUrl} target="_blank" rel="noopener noreferrer" className="link-btn">
              {t('deck.details')}
            </a>
          ) : (
            <a href={mapsUrl(place)} target="_blank" rel="noopener noreferrer" className="link-btn">
              {t('deck.maps')}
            </a>
          )}
          {up?.status !== 'skip' && up?.status !== 'visited' && (
            <button
              type="button"
              className="link-btn subtle"
              onClick={() => {
                void setStatus(place, 'skip');
                say({ key: 'kiwi.never', params: { name: place.name } });
              }}
            >
              {t('deck.never')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function WhyBox({ why }: { why: WhyReason[] }) {
  const { t, i18n } = useTranslation();
  const zh = i18n.language.startsWith('zh');
  const line = (r: WhyReason) => {
    switch (r.k) {
      case 'greatWalk':
        return t('why.greatWalk');
      case 'guide':
        return t('why.guide', { text: zh ? r.zh : r.en });
      case 'wikiViews':
        return t('why.wikiViews', { n: new Intl.NumberFormat(i18n.language, { notation: 'compact' }).format(r.v) });
      case 'highlights':
        return t('why.highlights', { count: r.v });
    }
  };
  return (
    <div className="why">
      <b>{t('why.title')}</b>
      <ul>
        {why.slice(0, 3).map((r, i) => (
          <li key={i}>{line(r)}</li>
        ))}
      </ul>
    </div>
  );
}
