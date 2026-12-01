import { useTranslation } from 'react-i18next';
import { useApp } from '../state/AppState';
import { KiwiBird } from './icons';

export function KiwiBubble({ small }: { small?: boolean }) {
  const { t } = useTranslation();
  const { kiwi, matchCount, drawing } = useApp();
  const params = kiwi.key === "kiwi.hello" ? { count: matchCount } : (kiwi.params ?? {});
  return (
    <div className={small ? 'kiwi-row small' : 'kiwi-row'}>
      <KiwiBird size={small ? 62 : 86} bob={drawing} />
      <div className="bubble" aria-live="polite">
        <b className="kiwi-name">{t('kiwi.name')}</b>
        <span>{t(kiwi.key, params)}</span>
      </div>
    </div>
  );
}
