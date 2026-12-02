import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '../state/AppState';
import { KiwiBird } from './icons';
import { KiwiDialog } from './KiwiDialog';

export function KiwiBubble({ small }: { small?: boolean }) {
  const { t } = useTranslation();
  const { kiwi, matchCount, drawing, outfit, progress, quests } = useApp();
  const [open, setOpen] = useState(false);
  const params = kiwi.key === 'kiwi.hello' ? { count: matchCount } : (kiwi.params ?? {});
  const left = quests.filter((q) => !q.done).length;
  return (
    <div className={small ? 'kiwi-row small' : 'kiwi-row'}>
      <button type="button" className="kiwi-btn" onClick={() => setOpen(true)} aria-label={t('kiwiCard.open')}>
        <KiwiBird size={small ? 62 : 86} bob={drawing} outfit={outfit} />
        {left > 0 && <span className="quest-dot">{left}</span>}
      </button>
      <div className="bubble" aria-live="polite">
        <b className="kiwi-name">
          {t('kiwi.name')} <span className="level-tag">Lv.{progress.level}</span>
        </b>
        <span>{t(kiwi.key, params)}</span>
      </div>
      <KiwiDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
