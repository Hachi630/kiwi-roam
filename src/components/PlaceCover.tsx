import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { miniMapImage } from '../lib/miniMap';
import { typeColors, typeIcons } from '../theme/tokens';
import type { Place, PlaceLite } from '../types';
import { CardArt } from './icons';

type Props = { place: PlaceLite; detail?: Place };

/** Card header: a real photo when the data has one, else a cozy-styled map
 *  of the surroundings, else the illustrated scene. */
export function PlaceCover({ place, detail }: Props) {
  const { t } = useTranslation();
  // remember a failed photo per place, so the next place starts fresh
  const [failedId, setFailedId] = useState<string | null>(null);

  if (!detail) return <CardArt type={place.type} />;

  const photo = detail.photo;
  if (photo && failedId !== place.id) {
    return (
      <div className="card-art card-photo">
        <img src={photo.url} alt="" loading="eager" decoding="async" draggable={false} onError={() => setFailedId(place.id)} />
        <a className="photo-credit" href={photo.page ?? photo.url} target="_blank" rel="noopener noreferrer">
          {t('photo.credit', { credit: photo.credit, licence: photo.licence })}
        </a>
      </div>
    );
  }
  return <MapCover key={place.id} place={place} />;
}

function MapCover({ place }: { place: PlaceLite }) {
  const { t } = useTranslation();
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    miniMapImage(place).then(
      (url) => alive && setSrc(url),
      () => alive && setFailed(true),
    );
    return () => {
      alive = false;
    };
  }, [place]);

  if (failed) return <CardArt type={place.type} />;
  return (
    <div className="card-art card-map">
      {src ? <img src={src} alt="" draggable={false} /> : <div className="card-map-wait" />}
      <svg className="map-pin" width="40" height="48" viewBox="0 0 40 48" aria-hidden="true">
        <path d="M20 46 C20 46 4 30 4 18 a16 16 0 0 1 32 0 C36 30 20 46 20 46 Z" fill="#fff" stroke="#FFE38A" strokeWidth="3" />
        <g transform="translate(12 10)">
          <path d={typeIcons[place.type]} fill={typeColors[place.type]} />
        </g>
      </svg>
      <span className="photo-credit">{t('photo.map')}</span>
    </div>
  );
}
