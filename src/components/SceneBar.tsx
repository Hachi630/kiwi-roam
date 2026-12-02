import { useTranslation } from 'react-i18next';
import { SCENE_KEYS, type SceneKey } from '../lib/draw';
import { useApp } from '../state/AppState';

const ICONS: Record<SceneKey, string> = {
  halfDay: '☀️',
  sunset: '🌅',
  family: '🧸',
  hardcore: '⛰️',
  rainy: '🌧️',
};

/** One-tap trip ideas above the deck; tapping the active one clears it. */
export function SceneBar() {
  const { t } = useTranslation();
  const { filters, setFilters } = useApp();
  return (
    <div className="scene-bar" role="group" aria-label={t('scenes.label')}>
      {SCENE_KEYS.map((k) => (
        <button
          key={k}
          type="button"
          className="scene-chip"
          aria-pressed={filters.scene === k}
          title={t(`scenes.${k}_hint`)}
          onClick={() => setFilters({ ...filters, scene: filters.scene === k ? undefined : k })}
        >
          <span aria-hidden="true">{ICONS[k]}</span> {t(`scenes.${k}`)}
        </button>
      ))}
    </div>
  );
}
