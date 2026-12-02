import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ANIMAL_BY_ID } from '../config/animals';
import { todayISO } from '../lib/format';
import { XP } from '../lib/quests';
import { inSeason, ITEMS, SLOTS, type Item, type Slot } from '../lib/wardrobe';
import { useApp } from '../state/AppState';
import { KiwiBird } from './icons';
import { ShareButton } from './ShareButton';

type Props = { open: boolean; onClose: () => void };

/** Kiwi's profile: level, this week's quests and the wardrobe. */
export function KiwiDialog({ open, onClose }: Props) {
  const { t } = useTranslation();
  const { progress, quests, outfit, wearOutfit, unlocked, index } = useApp();
  const [slot, setSlot] = useState<Slot | 'all'>('all');
  const today = todayISO();

  const howTo = (it: Item): string => {
    const u = it.unlock;
    switch (u.kind) {
      case 'level':
        return t('wardrobe.level', { level: u.level });
      case 'badge':
        return t('wardrobe.badge', {
          badge: t(`badges.${u.badge}.name`),
          tier: t(`tiers.${(['bronze', 'silver', 'gold'] as const)[u.tier - 1]}`),
        });
      case 'animal':
        return t('wardrobe.animal', { name: ANIMAL_BY_ID.get(u.animal)?.mi ?? u.animal });
      case 'region':
        return t('wardrobe.region', { region: index?.regions[u.region]?.name ?? u.region });
      case 'season':
        return t(`wardrobe.season.${it.id}`);
    }
  };
  const shown = ITEMS.filter((it) => slot === 'all' || it.slot === slot);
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
        <KiwiBird size={120} outfit={outfit} scene />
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
        <h3>
          {t('kiwiCard.wardrobe')}{' '}
          <span className="wardrobe-count">{t('wardrobe.count', { n: unlocked.size, total: ITEMS.length })}</span>
        </h3>
        <div className="wardrobe-slots" role="tablist">
          {(['all', ...SLOTS] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={slot === k} onClick={() => setSlot(k)}>
              {k === 'all' ? t('wardrobe.all') : t(`wardrobe.slots.${k}`)}
            </button>
          ))}
        </div>
        <div className="wardrobe">
          {shown.map((it) => {
            const locked = !unlocked.has(it.id);
            const on = outfit.includes(it.id);
            const limited = it.unlock.kind === 'season' && inSeason(today, it.unlock.from, it.unlock.to);
            return (
              <button
                key={it.id}
                type="button"
                className="wardrobe-item"
                disabled={locked}
                aria-pressed={on}
                onClick={() => wearOutfit(it.id)}
                title={locked ? t('kiwiCard.unlockAt', { how: howTo(it) }) : t(`outfits.${it.id}`)}
              >
                {limited && <span className="wardrobe-limited">{t('wardrobe.limited')}</span>}
                <span className={locked ? 'wardrobe-art locked' : 'wardrobe-art'}>
                  <KiwiBird size={58} outfit={[it.id]} scene={it.slot === 'bg'} />
                </span>
                <span className="wardrobe-name">{t(`outfits.${it.id}`)}</span>
                {locked && <span className="wardrobe-how">{howTo(it)}</span>}
              </button>
            );
          })}
        </div>
      </section>

      <div className="dialog-actions">
        <ShareButton />
        <span className="spacer" />
        <button type="button" className="btn btn-small btn-go" onClick={onClose}>
          {t('common.close')}
        </button>
      </div>
    </dialog>
  );
}
