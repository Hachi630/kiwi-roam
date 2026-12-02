import type { DrawLog, UserPlace } from '../types';

/** Everything a person has made here, as one JSON file they can keep. */
export type Backup = {
  app: 'kiwi-roam';
  version: 1;
  exportedAt: string;
  places: UserPlace[];
  draws: DrawLog[];
  /** localStorage entries under SETTINGS_PREFIX (outfit, filters, language...). */
  settings: Record<string, string>;
};

export const SETTINGS_PREFIX = 'kiwi-roam.';

export function makeBackup(places: UserPlace[], draws: DrawLog[], settings: Record<string, string>, now = new Date()): Backup {
  return { app: 'kiwi-roam', version: 1, exportedAt: now.toISOString(), places, draws, settings };
}

const STATUSES = new Set(['want', 'visited', 'skip']);

function isUserPlace(v: unknown): v is UserPlace {
  const u = v as UserPlace;
  return (
    !!u &&
    typeof u.placeId === 'string' &&
    STATUSES.has(u.status) &&
    typeof u.updatedAt === 'string' &&
    !Number.isNaN(Date.parse(u.updatedAt))
  );
}

function isDraw(v: unknown): v is DrawLog {
  const d = v as DrawLog;
  return !!d && typeof d.placeId === 'string' && typeof d.drawnAt === 'string';
}

/** Reads a backup file; throws on anything that isn't one. Bad entries are dropped. */
export function parseBackup(text: string): Backup {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('not-json');
  }
  const b = raw as Partial<Backup>;
  if (!b || b.app !== 'kiwi-roam' || b.version !== 1 || !Array.isArray(b.places)) throw new Error('not-backup');
  const settings: Record<string, string> = {};
  for (const [k, v] of Object.entries(b.settings ?? {})) {
    if (k.startsWith(SETTINGS_PREFIX) && typeof v === 'string') settings[k] = v;
  }
  return {
    app: 'kiwi-roam',
    version: 1,
    exportedAt: typeof b.exportedAt === 'string' ? b.exportedAt : '',
    places: b.places.filter(isUserPlace),
    draws: Array.isArray(b.draws) ? b.draws.filter(isDraw) : [],
    settings,
  };
}

/** Last write wins per place, so importing an old backup never undoes newer check-ins. */
export function mergePlaces(current: UserPlace[], incoming: UserPlace[]): { merged: UserPlace[]; changed: UserPlace[] } {
  const byId = new Map(current.map((u) => [u.placeId, u]));
  const changed: UserPlace[] = [];
  for (const u of incoming) {
    const cur = byId.get(u.placeId);
    if (!cur || Date.parse(u.updatedAt) > Date.parse(cur.updatedAt)) {
      byId.set(u.placeId, u);
      changed.push(u);
    }
  }
  return { merged: [...byId.values()], changed };
}

/** Draws not already logged here. */
export function newDraws(current: DrawLog[], incoming: DrawLog[]): DrawLog[] {
  const seen = new Set(current.map((d) => `${d.placeId}@${d.drawnAt}`));
  return incoming.filter((d) => !seen.has(`${d.placeId}@${d.drawnAt}`));
}

export function backupFileName(now = new Date()): string {
  return `kiwi-roam-backup-${now.toISOString().slice(0, 10)}.json`;
}
