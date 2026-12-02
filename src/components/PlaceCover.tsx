import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { aerialTileUrl, hasLinzKey } from '../config/basemaps';
import { typeColors, typeIcons } from '../theme/tokens';
import type { Place, PlaceLite } from '../types';
import { CardArt } from './icons';

type Props = { place: PlaceLite; detail?: Place };

/** Card header: a real photo when the data has one, else a LINZ aerial view
 *  centred on the place, else the illustrated scene. */
export function PlaceCover({ place, detail }: Props) {
  const { t } = useTranslation();
  // remember which source failed, per place, so the next place starts fresh
  const [fail, setFail] = useState<{ id: string; kind: 'photo' | 'aerial' } | null>(null);
  const failed = fail?.id === place.id ? fail.kind : null;
  const setFailed = (kind: 'photo' | 'aerial') => setFail({ id: place.id, kind });

  if (!detail) return <CardArt type={place.type} />;

  const photo = detail.photo;
  if (photo && failed !== 'photo' && failed !== 'aerial') {
    return (
      <div className="card-art card-photo">
        <img src={photo.url} alt="" loading="eager" decoding="async" draggable={false} onError={() => setFailed('photo')} />
        <a className="photo-credit" href={photo.page ?? photo.url} target="_blank" rel="noopener noreferrer">
          {t('photo.credit', { credit: photo.credit, licence: photo.licence })}
        </a>
      </div>
    );
  }
  if (hasLinzKey && failed !== 'aerial') {
    return <AerialCover place={place} onError={() => setFailed('aerial')} />;
  }
  return <CardArt type={place.type} />;
}

const TILE = 256;

function AerialCover({ place, onError }: { place: PlaceLite; onError: () => void }) {
  const { t } = useTranslation();
  // beaches and parks are big; tracks start at a car park, show a little more around them
  const z = place.type === 'sight' || place.type === 'falls' ? 17 : 16;
  const n = TILE * 2 ** z;
  const px = ((place.lng + 180) / 360) * n;
  const lat = (place.lat * Math.PI) / 180;
  const py = ((1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2) * n;
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  const tiles = [];
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const x = tx + dx;
      const y = ty + dy;
      tiles.push(
        <img
          key={`${x}-${y}`}
          src={aerialTileUrl(z, x, y)}
          alt=""
          width={TILE}
          height={TILE}
          draggable={false}
          onError={dx === 0 && dy === 0 ? onError : undefined}
          style={{ left: x * TILE - px, top: y * TILE - py }}
        />,
      );
    }
  }
  return (
    <div className="card-art card-aerial">
      <div className="aerial-anchor">{tiles}</div>
      <svg className="aerial-pin" width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <circle cx="17" cy="17" r="15" fill="#fff" stroke="#FFE38A" strokeWidth="3" />
        <g transform="translate(9 9)">
          <path d={typeIcons[place.type]} fill={typeColors[place.type]} />
        </g>
      </svg>
      <span className="photo-credit">{t('photo.aerial')}</span>
    </div>
  );
}
