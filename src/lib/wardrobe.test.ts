import { describe, expect, it } from 'vitest';
import { ANIMAL_BY_ID } from '../config/animals';
import type { PlaceLite, UserPlace } from '../types';
import type { BadgeCtx } from './achievements';
import { inSeason, ITEM_BY_ID, ITEMS, LEVELS, toggleItem, unlockedItems } from './wardrobe';

const place = (id: string, region: string): PlaceLite => ({ id, name: id, type: 'beach', region, lat: -41, lng: 174 });
const places = [place('w', 'wellington'), place('a', 'auckland')];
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
  regions: {},
  animals: ANIMAL_BY_ID,
});

describe('wardrobe', () => {
  it('has unique ids and one item per level from 2 to 20', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    const levels = ITEMS.flatMap((i) => (i.unlock.kind === 'level' ? [i.unlock.level] : []));
    expect(levels.sort((a, b) => a - b)).toEqual(Array.from({ length: 19 }, (_, i) => i + 2));
    expect(LEVELS).toHaveLength(20);
  });

  it('references animals that exist', () => {
    for (const i of ITEMS) if (i.unlock.kind === 'animal') expect(ANIMAL_BY_ID.has(i.unlock.animal)).toBe(true);
  });

  it('unlocks by level, region, animal and season', () => {
    const got = unlockedItems(ctx([visit('w', '2026-12-05', { seen: ['kea'] })]), 3);
    expect(got.has('scarf')).toBe(true);
    expect(got.has('hat')).toBe(true);
    expect(got.has('backpack')).toBe(false);
    expect(got.has('kite')).toBe(true); // wellington
    expect(got.has('keafeather')).toBe(true);
    expect(got.has('pohutukawa')).toBe(true); // December
    expect(got.has('starcape')).toBe(false);
  });

  it('ignores places that are only wanted', () => {
    const got = unlockedItems(ctx([{ placeId: 'w', status: 'want', updatedAt: '2026-12-05T00:00:00Z' }]), 1);
    expect(got.size).toBe(0);
  });

  it('handles seasons across the new year', () => {
    expect(inSeason('2027-01-10', '12-01', '01-31')).toBe(true);
    expect(inSeason('2026-11-30', '12-01', '01-31')).toBe(false);
    expect(inSeason('2026-04-01', '03-01', '05-31')).toBe(true);
  });

  it('keeps one item per slot', () => {
    expect(ITEM_BY_ID.get('hat')?.slot).toBe(ITEM_BY_ID.get('crown')?.slot);
    expect(toggleItem(['hat', 'scarf'], 'crown')).toEqual(['scarf', 'crown']);
    expect(toggleItem(['golden'], 'midnight')).toEqual(['midnight']);
  });
});
