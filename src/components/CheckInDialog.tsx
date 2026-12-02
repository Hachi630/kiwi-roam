import { useEffect, useRef, useState } from 'react';
import { ANIMALS } from '../config/animals';
import { useTranslation } from 'react-i18next';
import { todayISO } from '../lib/format';
import { loadPlace } from '../lib/places';
import { useApp } from '../state/AppState';
import type { PlaceLite, UserPlace } from '../types';
import { AnimalArt } from './animals';

type Props = { place: PlaceLite | null; onClose: () => void };

export function CheckInDialog({ place, onClose }: Props) {
  const { t } = useTranslation();
  const { user, checkIn, removeCheckIn, say } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const existing = place ? user.get(place.id) : undefined;
  const wasVisited = existing?.status === 'visited';
  const [date, setDate] = useState(todayISO());
  const [rating, setRating] = useState<UserPlace['rating']>();
  const [note, setNote] = useState('');
  const [seen, setSeen] = useState<string[]>([]);
  const [nearby, setNearby] = useState<string[]>([]);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (place) {
      setDate(wasVisited && existing?.visitedOn ? existing.visitedOn : todayISO());
      setRating(wasVisited ? existing?.rating : undefined);
      setNote(wasVisited ? (existing?.note ?? '') : '');
      setSeen(wasVisited ? (existing?.seen ?? []) : []);
      setNearby([]);
      setShowAll(false);
      loadPlace(place)
        .then((d) => setNearby(d?.wildlife ?? []))
        .catch(() => {});
      if (!d.open) d.showModal();
    } else if (d.open) d.close();
    // only reset when a different place opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place]);

  if (!place) return <dialog ref={ref} className="dialog" onClose={onClose} />;

  // nearby animals first; anything already ticked stays visible
  const shortlist = new Set([...nearby, ...seen]);
  const pickable = showAll
    ? [...ANIMALS].sort((a, b) => Number(shortlist.has(b.id)) - Number(shortlist.has(a.id)))
    : ANIMALS.filter((a) => shortlist.has(a.id));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const unlocked = await checkIn(place, { visitedOn: date, rating, note: note.trim() || undefined, seen });
    if (!wasVisited && !unlocked) say({ key: 'kiwi.visited' });
    onClose();
  };

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onCancel={onClose}>
      <form onSubmit={submit} className="checkin">
        <h2>
          {t('checkIn.title')} · <span className="dialog-place">{place.name}</span>
        </h2>
        <label>
          <span>{t('checkIn.date')}</span>
          <input type="date" value={date} max={todayISO()} required onChange={(e) => setDate(e.target.value)} />
        </label>
        <fieldset className="stars">
          <legend>{t('checkIn.rating')}</legend>
          {([1, 2, 3, 4, 5] as const).map((n) => (
            <button
              key={n}
              type="button"
              className={rating && n <= rating ? 'star on' : 'star'}
              aria-label={t('checkIn.star', { count: n })}
              aria-pressed={rating === n}
              onClick={() => setRating(rating === n ? undefined : n)}
            >
              ★
            </button>
          ))}
        </fieldset>
        <fieldset className="met">
          <legend>{t('checkIn.met')}</legend>
          <div className="met-grid">
            {pickable.map((a) => (
              <button
                key={a.id}
                type="button"
                className="met-chip"
                aria-pressed={seen.includes(a.id)}
                onClick={() => setSeen((s) => (s.includes(a.id) ? s.filter((x) => x !== a.id) : [...s, a.id]))}
              >
                <AnimalArt id={a.id} size={34} />
                <span>{a.mi}</span>
              </button>
            ))}
          </div>
          <button type="button" className="link-btn subtle" onClick={() => setShowAll((v) => !v)}>
            {showAll ? t('checkIn.fewerAnimals') : t('checkIn.moreAnimals')}
          </button>
        </fieldset>
        <label>
          <span>{t('checkIn.note')}</span>
          <textarea
            rows={3}
            value={note}
            placeholder={t('checkIn.notePlaceholder')}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <div className="dialog-actions">
          {wasVisited && (
            <button
              type="button"
              className="btn btn-small btn-white danger"
              onClick={async () => {
                await removeCheckIn(place);
                onClose();
              }}
            >
              {t('checkIn.remove')}
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="btn btn-small btn-white" onClick={onClose}>
            {t('checkIn.cancel')}
          </button>
          <button type="submit" className="btn btn-small btn-go">
            {t('checkIn.save')}
          </button>
        </div>
      </form>
    </dialog>
  );
}
