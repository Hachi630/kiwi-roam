import { describe, expect, it } from 'vitest';
import type { PlaceLite, UserPlace } from '../types';
import {
  bestRelax,
  candidates,
  draw,
  DURATION_BUCKETS,
  haversineKm,
  weightedPick,
  weightOf,
  type DrawContext,
  type DrawFilters,
} from './draw';

const AKL = { lat: -36.8485, lng: 174.7633 };
const CHC = { lat: -43.5321, lng: 172.6362 };

const places: PlaceLite[] = [
  { id: 'a', name: 'Piha Beach', type: 'beach', region: 'auckland', lat: -36.954, lng: 174.47 },
  { id: 'b', name: 'Rangitoto Summit', type: 'hike', region: 'auckland', lat: -36.787, lng: 174.86, durationMin: 120 },
  { id: 'c', name: 'Hagley Park', type: 'park', region: 'canterbury', lat: -43.531, lng: 172.62 },
  { id: 'd', name: 'Avalanche Peak', type: 'hike', region: 'canterbury', lat: -42.94, lng: 171.56, durationMin: 480 },
  { id: 'e', name: 'Kitekite Falls', type: 'falls', region: 'auckland', lat: -36.95, lng: 174.5, durationMin: 30 },
];

const baseFilters: DrawFilters = { tier: 'all', types: [], regions: [], onlyUnvisited: false, nearFirst: false };
const NOW = new Date('2026-12-01T12:00:00Z');

function ctx(over: Partial<DrawContext> = {}): DrawContext {
  return { places, user: new Map(), recentDraws: [], now: NOW, rng: () => 0.5, ...over };
}

function user(entries: [string, UserPlace['status']][]): Map<string, UserPlace> {
  return new Map(entries.map(([id, status]) => [id, { placeId: id, status, updatedAt: NOW.toISOString() }]));
}

const ids = (ps: PlaceLite[]) => ps.map((p) => p.id).sort();

describe('haversineKm', () => {
  it('Auckland to Christchurch is about 760 km', () => {
    expect(haversineKm(AKL, CHC)).toBeGreaterThan(740);
    expect(haversineKm(AKL, CHC)).toBeLessThan(780);
  });
  it('zero for the same point', () => {
    expect(haversineKm(AKL, AKL)).toBe(0);
  });
});

describe('candidates', () => {
  it('returns everything with no filters', () => {
    expect(ids(candidates(baseFilters, ctx()))).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('filters by type and region', () => {
    const f = { ...baseFilters, types: ['hike' as const], regions: ['canterbury'] };
    expect(ids(candidates(f, ctx()))).toEqual(['d']);
  });

  it('treats a missing duration as matching', () => {
    const f = { ...baseFilters, duration: DURATION_BUCKETS.half };
    // b = 120 min matches; a, c have no duration; d (480) and e (30) are out
    expect(ids(candidates(f, ctx()))).toEqual(['a', 'b', 'c']);
  });

  it('filters by distance from origin', () => {
    const f = { ...baseFilters, maxDistanceKm: 50 };
    expect(ids(candidates(f, ctx({ origin: AKL })))).toEqual(['a', 'b', 'e']);
  });

  it('ignores the distance filter without an origin', () => {
    const f = { ...baseFilters, maxDistanceKm: 50 };
    expect(candidates(f, ctx())).toHaveLength(5);
  });

  it('always excludes skipped places', () => {
    expect(ids(candidates(baseFilters, ctx({ user: user([['a', 'skip']]) })))).toEqual(['b', 'c', 'd', 'e']);
  });

  it('excludes visited only when onlyUnvisited is on', () => {
    const u = user([['b', 'visited']]);
    expect(candidates(baseFilters, ctx({ user: u }))).toHaveLength(5);
    expect(ids(candidates({ ...baseFilters, onlyUnvisited: true }, ctx({ user: u })))).toEqual(['a', 'c', 'd', 'e']);
  });

  it('excludes places drawn in the last 7 days but not older ones', () => {
    const recentDraws = [
      { placeId: 'a', drawnAt: '2026-11-28T00:00:00Z' }, // 3.5 days ago
      { placeId: 'b', drawnAt: '2026-11-20T00:00:00Z' }, // 11 days ago
    ];
    expect(ids(candidates(baseFilters, ctx({ recentDraws })))).toEqual(['b', 'c', 'd', 'e']);
  });
});

describe('weights', () => {
  it('gives want places triple weight', () => {
    const c = ctx({ user: user([['a', 'want']]) });
    expect(weightOf(places[0], baseFilters, c)).toBe(3);
    expect(weightOf(places[1], baseFilters, c)).toBe(1);
  });

  it('near-first decreases weight with distance', () => {
    const f = { ...baseFilters, nearFirst: true };
    const c = ctx({ origin: AKL });
    const near = weightOf(places[1], f, c); // Rangitoto, ~10 km
    const far = weightOf(places[3], f, c); // Avalanche Peak, ~700 km
    expect(near).toBeGreaterThan(far * 10);
    expect(near).toBeLessThanOrEqual(1);
  });

  it('near-first is ignored without an origin', () => {
    expect(weightOf(places[3], { ...baseFilters, nearFirst: true }, ctx())).toBe(1);
  });
});

describe('weightedPick', () => {
  it('respects weights', () => {
    const items = ['x', 'y'];
    const w = (s: string) => (s === 'x' ? 1 : 3);
    expect(weightedPick(items, w, () => 0.2)).toBe('x'); // 0.8 < 1
    expect(weightedPick(items, w, () => 0.3)).toBe('y'); // 1.2 >= 1
    expect(weightedPick(items, w, () => 0.9999)).toBe('y');
  });

  it('roughly matches the weight ratio over many draws', () => {
    let seed = 1;
    const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    let y = 0;
    for (let i = 0; i < 4000; i++) if (weightedPick(['x', 'y'], (s) => (s === 'x' ? 1 : 3), rng) === 'y') y++;
    expect(y / 4000).toBeGreaterThan(0.7);
    expect(y / 4000).toBeLessThan(0.8);
  });
});

describe('draw', () => {
  it('returns a place and candidate count', () => {
    const r = draw({ ...baseFilters, types: ['falls'] }, ctx());
    expect(r).toEqual({ ok: true, place: places[4], candidates: 1 });
  });

  it('suggests the filter that frees the most places', () => {
    // hikes in canterbury under an hour: nothing. Dropping duration frees 1,
    // dropping region frees 0 (b is 120), dropping type frees c.
    const f = { ...baseFilters, types: ['hike' as const], regions: ['canterbury'], duration: DURATION_BUCKETS.short };
    const r = draw(f, ctx());
    expect(r.ok).toBe(false);
    if (!r.ok) expect(['duration', 'types']).toContain(r.relax);
  });

  it('points at the recent-draw rule when that is the blocker', () => {
    const recentDraws = places.map((p) => ({ placeId: p.id, drawnAt: '2026-11-30T00:00:00Z' }));
    expect(draw(baseFilters, ctx({ recentDraws }))).toEqual({ ok: false, relax: 'recent' });
  });

  it('returns null relax when nothing would help', () => {
    const u = user(places.map((p) => [p.id, 'skip']));
    expect(bestRelax(baseFilters, ctx({ user: u }))).toBeNull();
  });
});

describe('quality tiers and scenes', () => {
  const ranked: PlaceLite[] = [
    { ...places[0], tier: 'top', score: 60 },
    { ...places[1], tier: 'rec', score: 20 },
    { ...places[2], score: 3 },
    places[3],
    { ...places[4], tier: 'top', score: 40 },
  ];
  const c = (over: Partial<DrawContext> = {}) => ctx({ places: ranked, ...over });

  it('top keeps only top picks, rec adds recommended ones', () => {
    expect(ids(candidates({ ...baseFilters, tier: 'top' }, c()))).toEqual(['a', 'e']);
    expect(ids(candidates({ ...baseFilters, tier: 'rec' }, c()))).toEqual(['a', 'b', 'e']);
    expect(candidates({ ...baseFilters, tier: 'all' }, c())).toHaveLength(5);
  });

  it('higher scores weigh more', () => {
    expect(weightOf(ranked[0], baseFilters, c())).toBeGreaterThan(weightOf(ranked[2], baseFilters, c()));
    expect(weightOf(ranked[3], baseFilters, c())).toBe(1);
  });

  it('scenes narrow the pool', () => {
    expect(ids(candidates({ ...baseFilters, scene: 'hardcore' }, c()))).toEqual(['d']);
    expect(ids(candidates({ ...baseFilters, scene: 'rainy' }, c()))).toEqual(['b', 'e']);
    expect(ids(candidates({ ...baseFilters, scene: 'family' }, c()))).toEqual(['a', 'c', 'e']);
  });

  it('suggests widening the tier when the top picks run out', () => {
    const u = user([
      ['a', 'skip'],
      ['e', 'skip'],
    ]);
    expect(bestRelax({ ...baseFilters, tier: 'top' }, c({ user: u }))).toBe('tier');
  });
});
