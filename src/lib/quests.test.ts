import { describe, expect, it } from 'vitest';
import { ANIMAL_BY_ID } from '../config/animals';
import type { PlaceLite, UserPlace } from '../types';
import type { BadgeCtx } from './achievements';
import {
  completedQuests,
  progressOf,
  QUEST_POOL,
  questsForWeek,
  weekQuests,
  weekStart,
  XP,
} from './quests';
import { toggleItem } from './wardrobe';

const place = (id: string, type: PlaceLite['type'], region = 'auckland'): PlaceLite => ({
  id,
  name: id,
  type,
  region,
  lat: -36.8,
  lng: 174.7,
});
const places = [place('b', 'beach'), place('h', 'hike'), place('f', 'falls', 'canterbury')];
const visit = (placeId: string, visitedOn: string, extra: Partial<UserPlace> = {}): UserPlace => ({
  placeId,
  status: 'visited',
  visitedOn,
  updatedAt: `${visitedOn}T00:00:00Z`,
  ...extra,
});
const ctx = (user: UserPlace[]): BadgeCtx => ({
  user,
  byId: new Map(places.map((p) => [p.id, p])),
  regions: { auckland: { name: 'Auckland', island: 'N' }, canterbury: { name: 'Canterbury', island: 'S' } },
  animals: ANIMAL_BY_ID,
});

describe('weeks', () => {
  it('starts weeks on Monday', () => {
    expect(weekStart('2026-12-02')).toBe('2026-11-30'); // Wednesday
    expect(weekStart('2026-11-30')).toBe('2026-11-30'); // Monday
    expect(weekStart('2026-12-06')).toBe('2026-11-30'); // Sunday
  });

  it('picks three distinct quests, the same every time', () => {
    const q = questsForWeek('2026-11-30');
    expect(q).toHaveLength(3);
    expect(new Set(q).size).toBe(3);
    expect(q.every((id) => QUEST_POOL.includes(id))).toBe(true);
    expect(questsForWeek('2026-11-30')).toEqual(q);
  });

  it('varies quests between weeks', () => {
    const weeks = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'];
    expect(new Set(weeks.map((w) => questsForWeek(w).join())).size).toBeGreaterThan(1);
  });
});

describe('quests', () => {
  it('scores only visits from that week', () => {
    // find a week whose quests include a type visit we can satisfy
    let monday = '2026-11-30';
    while (!questsForWeek(monday).includes('visit_beach')) {
      const d = new Date(`${monday}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + 7);
      monday = d.toISOString().slice(0, 10);
    }
    const inWeek = weekQuests(ctx([visit('b', monday)]), monday);
    expect(inWeek.find((q) => q.id === 'visit_beach')?.done).toBe(true);
    const lastWeek = new Date(`${monday}T00:00:00Z`);
    lastWeek.setUTCDate(lastWeek.getUTCDate() - 1);
    const outside = weekQuests(ctx([visit('b', lastWeek.toISOString().slice(0, 10))]), monday);
    expect(outside.find((q) => q.id === 'visit_beach')?.done).toBe(false);
    expect(completedQuests(ctx([visit('b', monday)])).has(`${monday}:visit_beach`)).toBe(true);
  });
});

describe('xp and levels', () => {
  it('starts at level 1 with no XP', () => {
    expect(progressOf(ctx([]))).toMatchObject({ xp: 0, level: 1, levelXp: 0, nextXp: 50 });
  });

  it('adds XP for visits, animals and badges', () => {
    const p = progressOf(ctx([visit('b', '2026-11-30', { seen: ['tui', 'tupoupou'] })]));
    // visit + common + rare animal + at least explorer bronze, sea bronze, rare bronze
    expect(p.xp).toBeGreaterThanOrEqual(XP.visit + XP.animal + XP.rareAnimal + 3 * XP.badgeTier);
    expect(p.level).toBeGreaterThanOrEqual(2);
  });
});

describe('outfits', () => {
  it('keeps one item per slot', () => {
    expect(toggleItem([], 'hat')).toEqual(['hat']);
    expect(toggleItem(['hat', 'scarf'], 'crown')).toEqual(['scarf', 'crown']);
    expect(toggleItem(['scarf'], 'scarf')).toEqual([]);
  });
});
