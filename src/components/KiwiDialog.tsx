import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { OUTFITS, XP } from '../lib/quests';
import { useApp } from '../state/AppState';
import { KiwiBird } from './icons';

type Props = { open: boolean; onClose: () => void };

/** Kiwi's profile: level, this week's quests and the wardrobe. */
export function KiwiDialog({ open, onClose }: Props) {
  const { t } = useTranslation();
  const { progress, quests, outfit, wearOutfit } = useApp();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const { xp, level, levelXp, nextXp } = progress;
  const pct = nextXp ? ((xp - levelXp) / (nextXp - levelXp)) * 100 : 100;

  return (
    <dialog ref={ref} className="dialog kiwi-dialog" onClose={onClose} onCancel={onClose}>
      <div className="kiwi-profile">
        <KiwiBird size={120} outfit={outfit} />
        <div className="kiwi-level">
          <h2>
            {t('kiwi.name')} <span className="level-tag">Lv.{level}</span>
          </h2>
          <div className="bar">
            <div style={{ width: `${pct}%` }} />
          </div>
          <span className="xp-text">
            {nextXp ? t('kiwiCard.xp', { xp, next: nextXp }) : t('kiwiCard.maxLevel', { xp })}
          </span>
        </div>
      </div>

      <section>
        <h3>{t('kiwiCard.quests')}</h3>
        <ul className="quest-list">
          {quests.map((q) => (
            <li key={q.id} className={q.done ? 'done' : ''}>
              <span className="quest-check" aria-hidden="true">
                {q.done ? '✓' : ''}
              </span>
              <span className="quest-name">{t(`quests.${q.id}`)}</span>
              <span className="quest-xp">+{XP.quest} XP</span>
            </li>
          ))}
        </ul>
        <p className="quest-reset">{t('kiwiCard.resets')}</p>
      </section>

      <section>
        <h3>{t('kiwiCard.wardrobe')}</h3>
        <div className="wardrobe">
          {OUTFITS.map((o) => {
            const locked = level < o.level;
            const on = outfit.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                className="wardrobe-item"
                disabled={locked}
                aria-pressed={on}
                onClick={() => wearOutfit(o.id)}
                title={locked ? t('kiwiCard.unlockAt', { level: o.level }) : t(`outfits.${o.id}`)}
              >
                <span className={locked ? 'wardrobe-art locked' : 'wardrobe-art'}>
                  <KiwiBird size={58} outfit={[o.id]} />
                </span>
                <span>{locked ? `Lv.${o.level}` : t(`outfits.${o.id}`)}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="dialog-actions">
        <span className="spacer" />
        <button type="button" className="btn btn-small btn-go" onClick={onClose}>
          {t('common.close')}
        </button>
      </div>
    </dialog>
  );
}
