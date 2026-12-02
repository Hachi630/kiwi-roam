import { badgeStates, metAnimals, type BadgeCtx, type BadgeId } from './achievements';

/** Kiwi's wardrobe. Items unlock by level, badges, animals met, regions
 *  visited or the season of a check-in. Like everything else it is derived
 *  from check-ins, so nothing extra is stored except what Kiwi is wearing. */

export type Slot = 'head' | 'face' | 'neck' | 'back' | 'hand' | 'colour' | 'bg';
export const SLOTS: Slot[] = ['head', 'face', 'neck', 'back', 'hand', 'colour', 'bg'];

export type Unlock =
  | { kind: 'level'; level: number }
  | { kind: 'badge'; badge: BadgeId; tier: number }
  | { kind: 'animal'; animal: string }
  | { kind: 'region'; region: string }
  /** a check-in between these month-days (MM-DD, inclusive, may wrap the new year) */
  | { kind: 'season'; from: string; to: string };

export type Item = { id: string; slot: Slot; unlock: Unlock };

const lv = (level: number): Unlock => ({ kind: 'level', level });
const badge = (b: BadgeId, tier: number): Unlock => ({ kind: 'badge', badge: b, tier });
const animal = (a: string): Unlock => ({ kind: 'animal', animal: a });
const region = (r: string): Unlock => ({ kind: 'region', region: r });
const season = (from: string, to: string): Unlock => ({ kind: 'season', from, to });

export const ITEMS: Item[] = [
  // one per level, 2-20
  { id: 'scarf', slot: 'neck', unlock: lv(2) },
  { id: 'hat', slot: 'head', unlock: lv(3) },
  { id: 'backpack', slot: 'back', unlock: lv(4) },
  { id: 'sunglasses', slot: 'face', unlock: lv(5) },
  { id: 'pole', slot: 'hand', unlock: lv(6) },
  { id: 'beanie', slot: 'head', unlock: lv(7) },
  { id: 'flower', slot: 'head', unlock: lv(8) },
  { id: 'map', slot: 'hand', unlock: lv(9) },
  { id: 'crown', slot: 'head', unlock: lv(10) },
  { id: 'compass', slot: 'neck', unlock: lv(11) },
  { id: 'golden', slot: 'colour', unlock: lv(12) },
  { id: 'bandana', slot: 'neck', unlock: lv(13) },
  { id: 'aurora', slot: 'bg', unlock: lv(14) },
  { id: 'explorer', slot: 'head', unlock: lv(15) },
  { id: 'lantern', slot: 'hand', unlock: lv(16) },
  { id: 'midnight', slot: 'colour', unlock: lv(17) },
  { id: 'headlamp', slot: 'head', unlock: lv(18) },
  { id: 'stars', slot: 'bg', unlock: lv(19) },
  { id: 'starcrown', slot: 'head', unlock: lv(20) },
  // badges
  { id: 'iceaxe', slot: 'hand', unlock: badge('type_hike', 2) },
  { id: 'surfboard', slot: 'back', unlock: badge('type_beach', 2) },
  { id: 'picnic', slot: 'hand', unlock: badge('type_park', 2) },
  { id: 'camera', slot: 'neck', unlock: badge('type_sight', 2) },
  { id: 'leafbrella', slot: 'hand', unlock: badge('type_falls', 2) },
  { id: 'alps', slot: 'bg', unlock: badge('regions', 2) },
  { id: 'binoculars', slot: 'neck', unlock: badge('animals', 1) },
  { id: 'notebook', slot: 'hand', unlock: badge('notes', 1) },
  { id: 'clover', slot: 'head', unlock: badge('lucky', 1) },
  // animals met
  { id: 'keafeather', slot: 'head', unlock: animal('kea') },
  { id: 'tuituft', slot: 'neck', unlock: animal('tui') },
  { id: 'ocean', slot: 'colour', unlock: animal('korora') },
  { id: 'beachball', slot: 'hand', unlock: animal('kekeno') },
  // regions visited
  { id: 'kete', slot: 'back', unlock: region('bay-of-plenty') },
  { id: 'kite', slot: 'hand', unlock: region('wellington') },
  { id: 'goldpan', slot: 'hand', unlock: region('west-coast') },
  { id: 'goggles', slot: 'face', unlock: region('canterbury') },
  // seasons (southern hemisphere)
  { id: 'pohutukawa', slot: 'head', unlock: season('12-01', '01-31') },
  { id: 'autumnleaf', slot: 'head', unlock: season('03-01', '05-31') },
  { id: 'starcape', slot: 'back', unlock: season('06-15', '07-31') },
];

export const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));

/** XP needed to reach each level (index 0 = level 1). */
export const LEVELS = [
  0, 50, 120, 220, 350, 520, 740, 1000, 1300, 1650, 2050, 2500, 3000, 3550, 4150, 4800, 5500, 6250, 7050, 7900,
];

export function inSeason(iso: string, from: string, to: string): boolean {
  const md = iso.slice(5, 10);
  return from <= to ? md >= from && md <= to : md >= from || md <= to;
}

/** Ids of every item unlocked for these check-ins at this Kiwi level. */
export function unlockedItems(ctx: BadgeCtx, level: number): Set<string> {
  const visited = ctx.user.filter((u) => u.status === 'visited');
  const met = metAnimals(visited);
  const regions = new Set(visited.map((u) => ctx.byId.get(u.placeId)?.region).filter(Boolean));
  const dates = visited.map((u) => u.visitedOn).filter((d): d is string => !!d);
  const badges = new Map(badgeStates(ctx).map((b) => [b.def.id, b.level]));
  const out = new Set<string>();
  for (const it of ITEMS) {
    const u = it.unlock;
    const ok =
      (u.kind === 'level' && level >= u.level) ||
      (u.kind === 'badge' && (badges.get(u.badge) ?? 0) >= u.tier) ||
      (u.kind === 'animal' && met.has(u.animal)) ||
      (u.kind === 'region' && regions.has(u.region)) ||
      (u.kind === 'season' && dates.some((d) => inSeason(d, u.from, u.to)));
    if (ok) out.add(it.id);
  }
  return out;
}

/** Put an item on (replacing whatever is in its slot) or take it off. */
export function toggleItem(worn: string[], id: string): string[] {
  if (worn.includes(id)) return worn.filter((w) => w !== id);
  const slot = ITEM_BY_ID.get(id)?.slot;
  return [...worn.filter((w) => ITEM_BY_ID.get(w)?.slot !== slot), id];
}
