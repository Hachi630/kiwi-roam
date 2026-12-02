import { describe, expect, it } from 'vitest';
import { ANIMAL_BY_ID } from '../config/animals';
import type { PlaceLite, UserPlace } from '../types';
import {
  badgeStates,
  levelUps,
  longestWeekendStreak,
  metAnimals,
  tierName,
  weekendKey,
  type BadgeCtx,
} from './achievements';

const place = (id: string, type: PlaceLite['type'], region: string): PlaceLite => ({
  id,
  name: id,
  type,
  region,
  lat: -36.8,
  lng: 174.7,
});

const places = [
  place('a', 'beach', 'auckland'),
  place('b', 'beach', 'auckland'),
  place('c', 'beach', 'canterbury'),
  place('d', 'falls', 'canterbury'),
];

const visit = (placeId: string, extra: Partial<UserPlace> = {}): UserPlace => ({
  placeId,
  status: 'visited',
  visitedOn: '2026-11-07',
  updatedAt: '2026-11-07T00:00:00Z',
  ...extra,
});

const ctx = (user: UserPlace[]): BadgeCtx => ({
  user,
  byId: new Map(places.map((p) => [p.id, p])),
  regions: { auckland: { name: 'Auckland', island: 'N' }, canterbury: { name: 'Canterbury', island: 'S' } },
  animals: ANIMAL_BY_ID,
});

const state = (user: UserPlace[], id: string) => badgeStates(ctx(user)).find((b) => b.def.id === id)!;

describe('badges', () => {
  it('counts visits by type, region and island', () => {
    const user = [visit('a'), visit('b'), visit('c'), visit('d')];
    expect(state(user, 'explorer')).toMatchObject({ progress: 4, level: 1, next: 10 });
    expect(state(user, 'type_beach')).toMatchObject({ progress: 3, level: 1 });
    expect(state(user, 'type_falls')).toMatchObject({ progress: 1, level: 1 });
    expect(state(user, 'regions').progress).toBe(2);
    expect(state(user, 'islands')).toMatchObject({ progress: 2, level: 1 });
  });

  it('ignores want and skip records', () => {
    const user = [visit('a', { status: 'want' }), visit('b', { status: 'skip', seen: ['kea'] })];
    expect(state(user, 'explorer').progress).toBe(0);
    expect(metAnimals(user).size).toBe(0);
  });

  it('counts animals met, by group and rarity', () => {
    const user = [visit('a', { seen: ['tui', 'korora'] }), visit('b', { seen: ['tui', 'tupoupou', 'weta'] })];
    expect(state(user, 'animals').progress).toBe(4);
    expect(state(user, 'birds').progress).toBe(2); // tui, korora
    expect(state(user, 'sea').progress).toBe(2); // korora, tupoupou
    expect(state(user, 'rare').progress).toBe(1); // tupoupou
  });

  it('counts notes and lucky draws', () => {
    const user = [visit('a', { note: 'nice' }), visit('b', { note: '  ' }), visit('c', { lucky: true })];
    expect(state(user, 'notes').progress).toBe(1);
    expect(state(user, 'lucky').progress).toBe(1);
  });

  it('names tiers, single-tier badges are gold', () => {
    const explorer = state([], 'explorer').def;
    expect(tierName(explorer, 0)).toBeNull();
    expect(tierName(explorer, 2)).toBe('silver');
    expect(tierName(state([], 'islands').def, 1)).toBe('gold');
  });

  it('reports level ups only', () => {
    const before = badgeStates(ctx([visit('a')]));
    const after = badgeStates(ctx([visit('a'), visit('d')]));
    expect(levelUps(before, after).map((b) => b.def.id)).toEqual(['type_falls', 'regions', 'islands']);
  });
});

describe('weekends', () => {
  it('maps Saturday and Sunday to the Saturday', () => {
    expect(weekendKey('2026-11-07')).toBe('2026-11-07'); // Saturday
    expect(weekendKey('2026-11-08')).toBe('2026-11-07'); // Sunday
    expect(weekendKey('2026-11-09')).toBeNull(); // Monday
  });

  it('finds the longest run of consecutive weekends', () => {
    expect(longestWeekendStreak([])).toBe(0);
    expect(longestWeekendStreak(['2026-11-07', '2026-11-08'])).toBe(1);
    // 3 weekends in a row, a gap, then 1
    expect(longestWeekendStreak(['2026-10-24', '2026-11-01', '2026-11-07', '2026-11-21'])).toBe(3);
  });
});
