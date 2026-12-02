import type { Animal } from '../config/animals';
import type { PlaceLite, PlaceType, RegionInfo, UserPlace } from '../types';

/** Everything badges are computed from. All derived from check-ins, so old
 *  records unlock badges too and nothing extra is stored. */
export type BadgeCtx = {
  user: readonly UserPlace[];
  byId: Map<string, PlaceLite>;
  regions: Record<string, RegionInfo>;
  animals: Map<string, Animal>;
};

export type BadgeId =
  | 'explorer'
  | `type_${PlaceType}`
  | 'regions'
  | 'islands'
  | 'animals'
  | 'birds'
  | 'sea'
  | 'rare'
  | 'notes'
  | 'lucky'
  | 'weekends';

export type BadgeDef = { id: BadgeId; tiers: number[] };

/** Thresholds per tier: bronze, silver, gold. One tier means gold only. */
export const BADGES: BadgeDef[] = [
  { id: 'explorer', tiers: [1, 10, 50] },
  { id: 'type_hike', tiers: [3, 10, 30] },
  { id: 'type_beach', tiers: [3, 10, 30] },
  { id: 'type_park', tiers: [3, 10, 30] },
  { id: 'type_sight', tiers: [3, 10, 30] },
  { id: 'type_falls', tiers: [1, 5, 15] },
  { id: 'regions', tiers: [2, 5, 10] },
  { id: 'islands', tiers: [2] },
  { id: 'animals', tiers: [5, 12, 20] },
  { id: 'birds', tiers: [3, 8, 14] },
  { id: 'sea', tiers: [1, 3, 5] },
  { id: 'rare', tiers: [1, 3, 5] },
  { id: 'notes', tiers: [3, 10, 25] },
  { id: 'lucky', tiers: [1, 5, 10] },
  { id: 'weekends', tiers: [2, 4, 8] },
];

export type Tier = 'bronze' | 'silver' | 'gold';

export function tierName(def: BadgeDef, level: number): Tier | null {
  if (level <= 0) return null;
  if (def.tiers.length === 1) return 'gold';
  return (['bronze', 'silver', 'gold'] as const)[level - 1];
}

export type BadgeState = { def: BadgeDef; progress: number; level: number; next?: number };

/** Animals met across all check-ins. */
export function metAnimals(user: Iterable<UserPlace>): Set<string> {
  const met = new Set<string>();
  for (const u of user) if (u.status === 'visited') for (const a of u.seen ?? []) met.add(a);
  return met;
}

/** Saturday (YYYY-MM-DD) of the weekend a date falls on, or null on weekdays. */
export function weekendKey(iso: string): string | null {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const dow = date.getUTCDay();
  if (dow === 6) return iso;
  if (dow !== 0) return null;
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/** Longest run of consecutive weekends with at least one visit. */
export function longestWeekendStreak(dates: Iterable<string>): number {
  const keys = new Set<string>();
  for (const d of dates) {
    const k = weekendKey(d);
    if (k) keys.add(k);
  }
  const days = [...keys].map((k) => Date.parse(`${k}T00:00:00Z`) / 86_400_000).sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && days[i] - days[i - 1] === 7 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return best;
}

export function badgeProgress(ctx: BadgeCtx): Map<BadgeId, number> {
  const visited = [...ctx.user].filter((u) => u.status === 'visited');
  const places = visited.map((u) => ctx.byId.get(u.placeId)).filter((p): p is PlaceLite => !!p);
  const met = [...metAnimals(visited)].map((id) => ctx.animals.get(id)).filter((a): a is Animal => !!a);
  const typeCount = (t: PlaceType) => places.filter((p) => p.type === t).length;
  const regions = new Set(places.map((p) => p.region));
  const islands = new Set([...regions].map((r) => ctx.regions[r]?.island).filter(Boolean));

  return new Map<BadgeId, number>([
    ['explorer', visited.length],
    ['type_hike', typeCount('hike')],
    ['type_beach', typeCount('beach')],
    ['type_park', typeCount('park')],
    ['type_sight', typeCount('sight')],
    ['type_falls', typeCount('falls')],
    ['regions', regions.size],
    ['islands', islands.size],
    ['animals', met.length],
    ['birds', met.filter((a) => a.tags.includes('bird')).length],
    ['sea', met.filter((a) => a.tags.includes('sea')).length],
    ['rare', met.filter((a) => a.rarity === 'rare').length],
    ['notes', visited.filter((u) => u.note?.trim()).length],
    ['lucky', visited.filter((u) => u.lucky).length],
    ['weekends', longestWeekendStreak(visited.map((u) => u.visitedOn).filter((d): d is string => !!d))],
  ]);
}

export function badgeStates(ctx: BadgeCtx): BadgeState[] {
  const progress = badgeProgress(ctx);
  return BADGES.map((def) => {
    const p = progress.get(def.id) ?? 0;
    const level = def.tiers.filter((t) => p >= t).length;
    return { def, progress: p, level, next: def.tiers[level] };
  });
}

/** Badges whose level went up between two states (for the unlock popup). */
export function levelUps(before: BadgeState[], after: BadgeState[]): BadgeState[] {
  const prev = new Map(before.map((b) => [b.def.id, b.level]));
  return after.filter((b) => b.level > (prev.get(b.def.id) ?? 0));
}
