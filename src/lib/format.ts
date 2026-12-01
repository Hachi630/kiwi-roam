import type { TFunction } from 'i18next';

export function formatDuration(t: TFunction, min: number): string {
  if (min >= 1440) return t('duration.day', { count: Math.round(min / 1440) });
  if (min < 60) return t('duration.min', { count: min });
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? t('duration.hrMin', { h, m }) : t('duration.hr', { count: h });
}

export function formatKm(km: number): number {
  return km < 10 ? Math.round(km * 10) / 10 : Math.round(km);
}

export function todayISO(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
