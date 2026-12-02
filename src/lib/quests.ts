import type { Animal } from '../config/animals';
import type { PlaceLite, PlaceType, UserPlace } from '../types';
import { badgeStates, metAnimals, type BadgeCtx } from './achievements';

/** Weekly quests, XP and Kiwi levels. Everything is derived from check-ins:
 *  each week's quests are picked from its Monday's date, so past weeks can be
 *  re-scored and nothing extra needs storing. */

export type QuestId =
  | `visit_${PlaceType}`
  | 'visit_two'
  | 'meet_bird'
  | 'meet_two'
  | 'write_note'
  | 'rate_place'
  | 'lucky'
  | 'new_region'
  | 'weekend';

export const QUEST_POOL: QuestId[] = [
  'visit_hike',
  'visit_beach',
  'visit_park',
  'visit_sight',
  'visit_falls',
  'visit_two',
  'meet_bird',
  'meet_two',
  'write_note',
  'rate_place',
  'lucky',
  'new_region',
  'weekend',
];

export const QUESTS_PER_WEEK = 3;
export const XP = { visit: 10, animal: 15, rareAnimal: 25, badgeTier: 20, quest: 30 } as const;

/** XP needed to reach each level (index 0 = level 1). */
export const LEVELS = [0, 50, 120, 220, 350, 520, 740, 1000, 1300, 1650];

const DAY = 86_400_000;
const toDay = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / DAY;
const fromDay = (d: number) => new Date(d * DAY).toISOString().slice(0, 10);

/** Monday (YYYY-MM-DD) of the week a date falls in. */
export function weekStart(iso: string): string {
  const d = toDay(iso);
  const dow = new Date(d * DAY).getUTCDay(); // 0 = Sunday
  return fromDay(d - ((dow + 6) % 7));
}

function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** The three quests for a week, the same for everyone. */
export function questsForWeek(monday: string): QuestId[] {
  const rnd = seeded(`kiwi-${monday}`);
  const pool = [...QUEST_POOL];
  const out: QuestId[] = [];
  while (out.length < QUESTS_PER_WEEK) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  return out;
}

type Visit = { u: UserPlace; p: PlaceLite; day: string };

function visitsOf(ctx: BadgeCtx): Visit[] {
  const out: Visit[] = [];
  for (const u of ctx.user) {
    if (u.status !== 'visited' || !u.visitedOn) continue;
    const p = ctx.byId.get(u.placeId);
    if (p) out.push({ u, p, day: u.visitedOn });
  }
  return out;
}

function questDone(q: QuestId, week: Visit[], before: Visit[], animals: Map<string, Animal>): boolean {
  const seen = new Set(week.flatMap((v) => v.u.seen ?? []));
  switch (q) {
    case 'visit_two':
      return week.length >= 2;
    case 'meet_bird':
      return [...seen].some((a) => animals.get(a)?.tags.includes('bird'));
    case 'meet_two':
      return seen.size >= 2;
    case 'write_note':
      return week.some((v) => v.u.note?.trim());
    case 'rate_place':
      return week.some((v) => v.u.rating);
    case 'lucky':
      return week.some((v) => v.u.lucky);
    case 'new_region': {
      const old = new Set(before.map((v) => v.p.region));
      return week.some((v) => !old.has(v.p.region));
    }
    case 'weekend':
      return week.some((v) => [0, 6].includes(new Date(toDay(v.day) * DAY).getUTCDay()));
    default:
      return week.some((v) => `visit_${v.p.type}` === q);
  }
}

export type QuestState = { id: QuestId; done: boolean };

export function weekQuests(ctx: BadgeCtx, monday: string): QuestState[] {
  const all = visitsOf(ctx);
  const week = all.filter((v) => weekStart(v.day) === monday);
  const before = all.filter((v) => v.day < monday);
  return questsForWeek(monday).map((id) => ({ id, done: questDone(id, week, before, ctx.animals) }));
}

/** Every quest completed in any week, as "monday:questId". */
export function completedQuests(ctx: BadgeCtx): Set<string> {
  const weeks = new Set(visitsOf(ctx).map((v) => weekStart(v.day)));
  const out = new Set<string>();
  for (const w of weeks) for (const q of weekQuests(ctx, w)) if (q.done) out.add(`${w}:${q.id}`);
  return out;
}

export type Progress = { xp: number; level: number; levelXp: number; nextXp?: number };

export function progressOf(ctx: BadgeCtx): Progress {
  const visits = visitsOf(ctx);
  const met = [...metAnimals(ctx.user)].map((a) => ctx.animals.get(a)).filter((a): a is Animal => !!a);
  const tiers = badgeStates(ctx).reduce((n, b) => n + b.level, 0);
  const xp =
    visits.length * XP.visit +
    met.reduce((n, a) => n + (a.rarity === 'rare' ? XP.rareAnimal : XP.animal), 0) +
    tiers * XP.badgeTier +
    completedQuests(ctx).size * XP.quest;
  const level = LEVELS.filter((t) => xp >= t).length;
  return { xp, level, levelXp: LEVELS[level - 1], nextXp: LEVELS[level] };
}

/** Kiwi's wardrobe. One item per slot is worn at a time. */
export type Outfit = { id: string; level: number; slot: 'head' | 'neck' | 'back' | 'face' | 'hand' };
export const OUTFITS: Outfit[] = [
  { id: 'scarf', level: 2, slot: 'neck' },
  { id: 'hat', level: 3, slot: 'head' },
  { id: 'backpack', level: 4, slot: 'back' },
  { id: 'sunglasses', level: 5, slot: 'face' },
  { id: 'pole', level: 6, slot: 'hand' },
  { id: 'flower', level: 8, slot: 'head' },
  { id: 'crown', level: 10, slot: 'head' },
];

/** Put an item on (replacing whatever is in its slot) or take it off. */
export function toggleOutfit(worn: string[], id: string): string[] {
  if (worn.includes(id)) return worn.filter((w) => w !== id);
  const slot = OUTFITS.find((o) => o.id === id)?.slot;
  return [...worn.filter((w) => OUTFITS.find((o) => o.id === w)?.slot !== slot), id];
}
