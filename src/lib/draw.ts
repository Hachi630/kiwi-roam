import type { PlaceLite, PlaceType, UserPlace } from '../types';

export type LatLng = { lat: number; lng: number };

/** Duration buckets in minutes; [min, max) with max = Infinity for open end. */
export type DurationRange = { min: number; max: number };

/** How picky the draw is: only the best places, good ones, or everything. */
export type Tier = 'top' | 'rec' | 'all';

/** Ready-made trip ideas; each one narrows the pool on top of the filters. */
export type SceneKey = 'halfDay' | 'sunset' | 'family' | 'hardcore' | 'rainy';

export const SCENES: Record<SceneKey, (p: PlaceLite) => boolean> = {
  // back by dinner: short or unknown durations
  halfDay: (p) => p.type !== 'hike' || (p.durationMin != null && p.durationMin <= 240),
  // somewhere to watch the sun go down
  sunset: (p) => p.type === 'beach' || p.type === 'sight',
  // easy outings for small legs
  family: (p) => p.type === 'beach' || p.type === 'park' || ((p.type === 'hike' || p.type === 'falls') && p.durationMin != null && p.durationMin <= 90),
  // a proper day (or more) on the hill
  hardcore: (p) => p.type === 'hike' && p.durationMin != null && p.durationMin >= 300,
  // waterfalls are at their best after rain; short bush walks stay sheltered
  rainy: (p) => p.type === 'falls' || (p.type === 'hike' && p.durationMin != null && p.durationMin <= 120),
};
export const SCENE_KEYS = Object.keys(SCENES) as SceneKey[];

export type DrawFilters = {
  tier: Tier;
  scene?: SceneKey;
  types: PlaceType[]; // empty = all types
  regions: string[]; // empty = all regions
  duration?: DurationRange; // places without a duration always match
  maxDistanceKm?: number; // needs origin
  onlyUnvisited: boolean;
  nearFirst: boolean; // weight by distance (needs origin)
};

export type DrawContext = {
  places: PlaceLite[];
  user: Map<string, UserPlace>;
  recentDraws: { placeId: string; drawnAt: string }[];
  origin?: LatLng;
  now?: Date;
  rng?: () => number;
};

export type RelaxHint = 'tier' | 'scene' | 'types' | 'regions' | 'duration' | 'distance' | 'onlyUnvisited' | 'recent';

export type DrawResult =
  | { ok: true; place: PlaceLite; candidates: number }
  | { ok: false; relax: RelaxHint | null };

export const RECENT_DAYS = 7;
export const WANT_WEIGHT = 3;
/** Score at which a place is twice as likely to be drawn as a score-0 one. */
export const SCORE_DOUBLE = 25;
/** Distance at which the near-first factor halves (km). */
export const NEAR_HALF_KM = 30;

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function recentSet(ctx: DrawContext): Set<string> {
  const now = (ctx.now ?? new Date()).getTime();
  const cutoff = now - RECENT_DAYS * 24 * 3600 * 1000;
  return new Set(ctx.recentDraws.filter((d) => Date.parse(d.drawnAt) >= cutoff).map((d) => d.placeId));
}

type Check = (p: PlaceLite) => boolean;

function buildChecks(f: DrawFilters, ctx: DrawContext): Record<RelaxHint, Check> {
  const recent = recentSet(ctx);
  const types = new Set(f.types);
  const regions = new Set(f.regions);
  return {
    tier: (p) => f.tier === 'all' || p.tier === 'top' || (f.tier === 'rec' && p.tier === 'rec'),
    scene: (p) => !f.scene || SCENES[f.scene](p),
    types: (p) => types.size === 0 || types.has(p.type),
    regions: (p) => regions.size === 0 || regions.has(p.region),
    duration: (p) =>
      !f.duration || p.durationMin == null || (p.durationMin >= f.duration.min && p.durationMin < f.duration.max),
    distance: (p) =>
      f.maxDistanceKm == null || !ctx.origin || haversineKm(ctx.origin, p) <= f.maxDistanceKm,
    onlyUnvisited: (p) => !f.onlyUnvisited || ctx.user.get(p.id)?.status !== 'visited',
    recent: (p) => !recent.has(p.id),
  };
}

/** Places that pass every filter and exclusion (skip is always excluded). */
export function candidates(f: DrawFilters, ctx: DrawContext): PlaceLite[] {
  const checks = Object.values(buildChecks(f, ctx));
  return ctx.places.filter((p) => ctx.user.get(p.id)?.status !== 'skip' && checks.every((c) => c(p)));
}

export function weightOf(p: PlaceLite, f: DrawFilters, ctx: DrawContext): number {
  let w = ctx.user.get(p.id)?.status === 'want' ? WANT_WEIGHT : 1;
  w *= 1 + (p.score ?? 0) / SCORE_DOUBLE;
  if (f.nearFirst && ctx.origin) {
    const km = haversineKm(ctx.origin, p);
    w *= 1 / (1 + km / NEAR_HALF_KM);
  }
  return w;
}

export function weightedPick<T>(items: T[], weight: (t: T) => number, rng: () => number): T {
  const ws = items.map(weight);
  const total = ws.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

/**
 * When nothing matches, find the single filter whose removal frees up the
 * most places. Returns null if relaxing any one filter still yields nothing.
 */
export function bestRelax(f: DrawFilters, ctx: DrawContext): RelaxHint | null {
  const checks = buildChecks(f, ctx);
  const pool = ctx.places.filter((p) => ctx.user.get(p.id)?.status !== 'skip');
  const keys = Object.keys(checks) as RelaxHint[];
  let best: RelaxHint | null = null;
  let bestCount = 0;
  for (const k of keys) {
    const others = keys.filter((o) => o !== k).map((o) => checks[o]);
    const n = pool.filter((p) => others.every((c) => c(p))).length;
    if (n > bestCount) {
      best = k;
      bestCount = n;
    }
  }
  return best;
}

export function draw(f: DrawFilters, ctx: DrawContext): DrawResult {
  const list = candidates(f, ctx);
  if (list.length === 0) return { ok: false, relax: bestRelax(f, ctx) };
  const place = weightedPick(list, (p) => weightOf(p, f, ctx), ctx.rng ?? Math.random);
  return { ok: true, place, candidates: list.length };
}

export const DURATION_BUCKETS: Record<string, DurationRange> = {
  short: { min: 0, max: 60 },
  half: { min: 60, max: 240 },
  day: { min: 240, max: 1440 },
  multi: { min: 1440, max: Infinity },
};
