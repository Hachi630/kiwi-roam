import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { navUrl } from '../lib/places';
import { useApp } from '../state/AppState';
import { KiwiBird } from './icons';
import { PlaceCard } from './PlaceCard';

type Dir = 'left' | 'right' | 'up';
const SWIPE_PX = 90;
const FLY_MS = 260;

type Props = { onCheckIn: () => void; keyboard: boolean };

export function CardDeck({ onCheckIn, keyboard }: Props) {
  const { t } = useTranslation();
  const { index, current, drawing, shuffle, drawNext, setStatus, say, user, outfit } = useApp();
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [fly, setFly] = useState<Dir | null>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);

  const act = (dir: Dir) => {
    if (!index || drawing || fly) return;
    if (!current) {
      if (dir === 'up') drawNext();
      return;
    }
    if (dir === 'up') {
      window.open(navUrl(current), '_blank', 'noopener');
      say({ key: 'kiwi.go' });
      return;
    }
    if (dir === 'right') {
      if (user.get(current.id)?.status !== 'visited') void setStatus(current, 'want');
      say({ key: 'kiwi.wanted', params: { name: current.name } });
    } else {
      say({ key: 'kiwi.skipped' });
    }
    setFly(dir);
    window.setTimeout(() => {
      setFly(null);
      drawNext();
    }, FLY_MS);
  };
  const actRef = useRef(act);
  actRef.current = act;

  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest('input, textarea, select, dialog[open]') || document.querySelector('dialog[open]')) return;
      const dir = ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up' } as const)[e.key as string];
      if (dir) {
        e.preventDefault();
        actRef.current(dir);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [keyboard]);

  // ---- swipe
  const onDown = (e: PointerEvent) => {
    if (!current || drawing || (e.target as HTMLElement).closest('a, button')) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!start.current || start.current.id !== e.pointerId) return;
    setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y });
  };
  const onUp = () => {
    const d = drag;
    start.current = null;
    setDrag(null);
    if (!d) return;
    if (d.x <= -SWIPE_PX) act('left');
    else if (d.x >= SWIPE_PX) act('right');
    else if (d.y <= -SWIPE_PX && Math.abs(d.y) > Math.abs(d.x)) act('up');
  };

  let style: React.CSSProperties | undefined;
  if (drag) style = { transform: `translate(${drag.x}px, ${drag.y}px) rotate(${-1 + drag.x / 18}deg)`, transition: 'none' };
  const hint = drag ? (drag.x <= -40 ? 'left' : drag.x >= 40 ? 'right' : drag.y <= -40 ? 'up' : null) : null;

  return (
    <div className="deck-col">
      <div className="deck">
        <div className="deck-back back2" />
        <div className="deck-back back1" />
        <div
          className={`deck-front${fly ? ` fly-${fly}` : ''}${drawing ? ' shaking' : ''}`}
          style={style}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {hint && <div className={`swipe-hint hint-${hint}`}>{t(hint === 'left' ? 'deck.skip' : hint === 'right' ? 'deck.want' : 'deck.go')}</div>}
          {drawing ? (
            <Shuffler names={shuffle.map((p) => p.name)} />
          ) : current ? (
            <PlaceCard key={current.id} place={current} sticker onCheckIn={onCheckIn} />
          ) : (
            <div className="ready-card">
              <KiwiBird size={120} bob outfit={outfit} />
              <h2>{index ? t('deck.ready') : t('deck.loading')}</h2>
              <p>{t('deck.readyHint')}</p>
            </div>
          )}
        </div>
      </div>

      <div className="deck-actions">
        <button type="button" className="btn btn-white" disabled={!current || drawing} onClick={() => act('left')}>
          {t('deck.skip')}
        </button>
        {current && !drawing ? (
          <button type="button" className="btn btn-go" onClick={() => act('up')}>
            {t('deck.go')}
          </button>
        ) : (
          <button type="button" className="btn btn-go" disabled={!index || drawing} onClick={() => drawNext()}>
            {t('deck.drawOne')}
          </button>
        )}
        <button type="button" className="btn btn-want" disabled={!current || drawing} onClick={() => act('right')}>
          {t('deck.want')}
        </button>
      </div>
      {current && !drawing && (
        <button type="button" className="redraw" onClick={() => drawNext()}>
          ↻ {t('deck.redraw')}
        </button>
      )}
      <p className="kbd-hint">{t('deck.keyboard')}</p>
    </div>
  );
}

function Shuffler({ names }: { names: string[] }) {
  const [i, setI] = useState(0);
  const { outfit } = useApp();
  useEffect(() => {
    const id = window.setInterval(() => setI((n) => n + 1), 75);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="shuffler" aria-live="polite">
      <KiwiBird size={90} bob outfit={outfit} />
      <div className="shuffle-name">{names[i % Math.max(names.length, 1)] ?? '...'}</div>
    </div>
  );
}
