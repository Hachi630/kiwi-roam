import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { exploredCells, loadLandCells } from '../lib/fog';
import { drawShareCard, shareOrDownload } from '../lib/shareCard';
import { useApp } from '../state/AppState';
import { formatPct } from '../state/useExplored';
import { KiwiBird } from './KiwiBird';
import { SouvenirArt, SOUVENIRS } from './souvenirs';
import { Stamp } from './stamps';

/** Makes a passport image (Kiwi, stats, stamps, souvenirs) and opens the
 *  share sheet, or downloads it where sharing files isn't supported. */
export function ShareButton({ className = 'btn btn-small btn-white' }: { className?: string }) {
  const { t } = useTranslation();
  const { index, user, met, progress, outfit } = useApp();
  const [busy, setBusy] = useState(false);

  const make = async () => {
    setBusy(true);
    try {
      const visited = [...user.values()]
        .filter((u) => u.status === 'visited')
        .map((u) => ({ u, p: index?.byId.get(u.placeId) }))
        .filter((r): r is { u: (typeof r)['u']; p: NonNullable<(typeof r)['p']> } => !!r.p)
        .sort((a, b) => (b.u.visitedOn ?? '').localeCompare(a.u.visitedOn ?? ''));
      const regions = new Set(visited.map((v) => v.p.region));
      const land = await loadLandCells().catch(() => null);
      const pct = land ? (exploredCells(land, visited.map((v) => v.p)) / land.cells.length) * 100 : 0;
      const blob = await drawShareCard({
        title: t('share.title'),
        subtitle: t('share.subtitle'),
        level: `${t('kiwi.name')} Lv.${progress.level}`,
        stats: [
          { value: String(visited.length), label: t('share.stamps') },
          { value: String(regions.size), label: t('share.regions') },
          { value: String(met.size), label: t('share.animals') },
          { value: `${formatPct(pct)}%`, label: t('share.explored') },
        ],
        kiwi: <KiwiBird size={300} outfit={outfit} scene />,
        stamps: visited
          .slice(0, 8)
          .map(({ p, u }) => <Stamp key={p.id} id={p.id} name={p.name} type={p.type} date={u.visitedOn} size={176} />),
        stampsLabel: t('share.recent'),
        souvenirs: Object.keys(SOUVENIRS)
          .filter((r) => regions.has(r))
          .map((r) => <SouvenirArt key={r} region={r} size={80} />),
        souvenirsLabel: t('shelf.title'),
        footer: 'kiwi-roam.xingyuan0630.workers.dev',
      });
      await shareOrDownload(blob, 'kiwi-roam-passport.png');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" className={className} onClick={() => void make()} disabled={busy}>
      {busy ? t('share.making') : t('share.button')}
    </button>
  );
}
