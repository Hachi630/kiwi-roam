import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ANIMAL_BY_ID } from '../config/animals';
import { tierName, type BadgeId, type BadgeState, type Tier } from '../lib/achievements';
import { XP } from '../lib/quests';
import { useApp } from '../state/AppState';
import { typeIcons } from '../theme/tokens';
import { AnimalArt } from './animals';
import { KiwiBird } from './icons';
import { REGION_NAMES, SouvenirArt } from './souvenirs';
import { Stamp } from './stamps';

const ICONS: Record<BadgeId, string> = {
  explorer:
    'M8 1 a7 7 0 1 1 0 14 a7 7 0 1 1 0 -14 Z M8 3 a5 5 0 1 0 0 10 a5 5 0 1 0 0 -10 Z M8 3.8 L9.7 8 L8 12.2 L6.3 8 Z',
  type_hike: typeIcons.hike,
  type_beach: typeIcons.beach,
  type_park: typeIcons.park,
  type_sight: typeIcons.sight,
  type_falls: typeIcons.falls,
  regions: 'M8 1 C4.6 1 3 3.4 3 6 C3 9.6 8 15 8 15 C8 15 13 9.6 13 6 C13 3.4 11.4 1 8 1 Z',
  islands: 'M3 2.5 Q7.5 1.5 7.5 5.5 Q6.5 8 4 7 Q1.5 5 3 2.5 Z M9.5 7.5 Q14 7.5 13.5 11 Q11.5 15 8 14 Q7 11 9.5 7.5 Z',
  animals:
    'M4.5 10 Q8 6.5 11.5 10 Q12.5 13.5 8 13.5 Q3.5 13.5 4.5 10 Z M2.2 6.6 a1.5 1.8 0 1 0 3 0 a1.5 1.8 0 1 0 -3 0 Z M5.2 3.8 a1.5 1.8 0 1 0 3 0 a1.5 1.8 0 1 0 -3 0 Z M7.8 3.8 a1.5 1.8 0 1 0 3 0 a1.5 1.8 0 1 0 -3 0 Z M10.8 6.6 a1.5 1.8 0 1 0 3 0 a1.5 1.8 0 1 0 -3 0 Z',
  birds: 'M1.5 9 Q5 4.5 9.5 7 L14.5 4.5 L11.5 9.5 Q9 13.5 4 12 Z',
  sea: typeIcons.beach,
  rare: 'M8 1 L9.6 6.4 L15 8 L9.6 9.6 L8 15 L6.4 9.6 L1 8 L6.4 6.4 Z',
  notes: 'M11 1.5 L14.5 5 L6 13.5 L1.5 14.5 L2.5 10 Z',
  lucky: 'M9.5 1 L3 9 H7.2 L6 15 L13 6.5 H8.8 Z',
  weekends: 'M2 3 H14 V6 H2 Z M2 7 H14 V14 H2 Z M5 1 H6.5 V4 H5 Z M9.5 1 H11 V4 H9.5 Z',
};

const TIER: Record<Tier | 'locked', { bg: string; lip: string; icon: string }> = {
  bronze: { bg: '#E0A36E', lip: '#A8662F', icon: '#6B3E17' },
  silver: { bg: '#D5DDE3', lip: '#96A1AC', icon: '#4F5B66' },
  gold: { bg: '#F7D35C', lip: '#C99A1E', icon: '#7A5410' },
  locked: { bg: '#EDE4CF', lip: '#D6C8A6', icon: '#BBA982' },
};

export function Medal({ state, size = 64 }: { state: BadgeState; size?: number }) {
  const c = TIER[tierName(state.def, state.level) ?? 'locked'];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="medal">
      <circle cx="32" cy="35" r="27" fill={c.lip} />
      <circle cx="32" cy="31" r="27" fill={c.bg} />
      <circle cx="32" cy="31" r="21" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.5" strokeDasharray="3 4" />
      <g transform="translate(18 17) scale(1.75)">
        <path d={ICONS[state.def.id]} fill={c.icon} fillRule="evenodd" />
      </g>
    </svg>
  );
}

/** The goal shown for a badge: its next tier, or the top one once maxed. */
export function badgeGoal(s: BadgeState) {
  return s.next ?? s.def.tiers[s.def.tiers.length - 1];
}

export function UnlockDialog() {
  const { t } = useTranslation();
  const { unlocks, clearUnlocks, outfit } = useApp();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (unlocks && !d.open) d.showModal();
    if (!unlocks && d.open) d.close();
  }, [unlocks]);

  return (
    <dialog ref={ref} className="dialog unlock" onClose={clearUnlocks} onCancel={clearUnlocks}>
      {unlocks && (
        <>
          <h2 className="unlock-title">
            {t(
              unlocks.animals.length ||
                unlocks.badges.length ||
                unlocks.quests.length ||
                unlocks.outfits.length ||
                unlocks.souvenir ||
                unlocks.level
                ? 'unlock.title'
                : 'unlock.stamped',
            )}
          </h2>
          {unlocks.stamp && (
            <div className="unlock-stamp">
              <Stamp
                id={unlocks.stamp.id}
                name={unlocks.stamp.name}
                type={unlocks.stamp.type}
                date={unlocks.visitedOn}
                size={150}
                className="stamp-in"
              />
              <span>{t('unlock.newStamp')}</span>
            </div>
          )}
          <div className="unlock-grid">
            {unlocks.animals.map((id, i) => {
              const a = ANIMAL_BY_ID.get(id);
              if (!a) return null;
              return (
                <div key={id} className={`unlock-item rarity-${a.rarity}`} style={{ animationDelay: `${i * 120}ms` }}>
                  <span className="unlock-kind">{t('unlock.newAnimal')}</span>
                  <AnimalArt id={id} size={92} />
                  <b>{a.mi}</b>
                  <span>{t(`animals.${id}.name`)}</span>
                  <span className={`rarity-pill ${a.rarity}`}>{t(`rarity.${a.rarity}`)}</span>
                </div>
              );
            })}
            {unlocks.badges.map((s, i) => {
              const tier = tierName(s.def, s.level);
              return (
                <div
                  key={s.def.id}
                  className="unlock-item"
                  style={{ animationDelay: `${(unlocks.animals.length + i) * 120}ms` }}
                >
                  <span className="unlock-kind">{t('unlock.newBadge')}</span>
                  <Medal state={s} size={84} />
                  <b>{t(`badges.${s.def.id}.name`)}</b>
                  <span>{t(`badges.${s.def.id}.desc`, { n: s.def.tiers[s.level - 1] })}</span>
                  {tier && <span className={`rarity-pill tier-${tier}`}>{t(`tiers.${tier}`)}</span>}
                </div>
              );
            })}
            {unlocks.souvenir && (
              <div className="unlock-item" style={{ animationDelay: `${(unlocks.animals.length + unlocks.badges.length) * 120}ms` }}>
                <span className="unlock-kind">{t('unlock.newSouvenir')}</span>
                <SouvenirArt region={unlocks.souvenir} size={84} />
                <b>{t(`souvenirs.${unlocks.souvenir}.name`)}</b>
                <span>{REGION_NAMES[unlocks.souvenir]}</span>
              </div>
            )}
            {unlocks.outfits.map((id, i) => (
              <div
                key={id}
                className="unlock-item"
                style={{ animationDelay: `${(unlocks.animals.length + unlocks.badges.length + 1 + i) * 120}ms` }}
              >
                <span className="unlock-kind">{t('unlock.newItem')}</span>
                <KiwiBird size={84} outfit={[id]} scene />
                <b>{t(`outfits.${id}`)}</b>
              </div>
            ))}
          </div>
          {unlocks.quests.length > 0 && (
            <ul className="quest-list unlock-quests">
              {unlocks.quests.map((q) => (
                <li key={q} className="done">
                  <span className="quest-check" aria-hidden="true">
                    ✓
                  </span>
                  <span className="quest-name">{t(`quests.${q}`)}</span>
                  <span className="quest-xp">+{XP.quest} XP</span>
                </li>
              ))}
            </ul>
          )}
          {unlocks.level && (
            <div className="unlock-level">
              <KiwiBird size={96} outfit={outfit} scene />
              <div>
                <b>{t('unlock.levelUp', { level: unlocks.level })}</b>
              </div>
            </div>
          )}
          <div className="dialog-actions">
            <span className="spacer" />
            <button type="button" className="btn btn-small btn-go" onClick={clearUnlocks} autoFocus>
              {t('unlock.ok')}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
