import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ANIMAL_BY_ID } from '../config/animals';
import { badgeStates, levelUps, metAnimals, type BadgeState } from '../lib/achievements';
import { addDraw, deleteUserPlace, loadRecentDraws, loadUserPlaces, putUserPlace } from '../lib/db';
import { candidates, draw, type DrawFilters, type LatLng, type RelaxHint } from '../lib/draw';
import { todayISO } from '../lib/format';
import {
  completedQuests,
  progressOf,
  weekQuests,
  weekStart,
  type Progress,
  type QuestState,
} from '../lib/quests';
import { loadIndex, type PlaceIndex } from '../lib/places';
import { toggleItem, unlockedItems } from '../lib/wardrobe';
import type { DrawLog, PlaceLite, UserPlace, UserStatus } from '../types';

export const DRAW_ANIM_MS = 600;

export type Origin = LatLng & { label: string; kind: 'gps' | 'city' };

export type KiwiMsg = { key: string; params?: Record<string, string | number> };

export type DurationKey = 'short' | 'half' | 'day' | 'multi';

export type FilterState = Omit<DrawFilters, 'duration'> & { duration?: DurationKey };

export const DEFAULT_FILTERS: FilterState = {
  tier: 'top',
  types: [],
  regions: [],
  onlyUnvisited: true,
  nearFirst: false,
};

const FILTER_KEY = 'kiwi-roam.filters';
const ORIGIN_KEY = 'kiwi-roam.origin';
const OUTFIT_KEY = 'kiwi-roam.outfit';

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}
function writeJSON(key: string, v: unknown) {
  try {
    if (v === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage blocked */
  }
}

export type CheckIn = { visitedOn: string; rating?: UserPlace['rating']; note?: string; seen?: string[] };

/** What a check-in just unlocked, for the celebration popup. */
export type Unlocks = {
  stamp?: PlaceLite;
  visitedOn?: string;
  animals: string[];
  badges: BadgeState[];
  quests: string[]; // quest ids finished by this check-in
  level?: number; // new Kiwi level, if it went up
  outfits: string[]; // wardrobe items unlocked by this check-in
  souvenir?: string; // region slug, on the first visit to a region
};

type Ctx = {
  index: PlaceIndex | null;
  loadError: boolean;
  user: Map<string, UserPlace>;
  filters: FilterState;
  setFilters: (f: FilterState) => void;
  origin?: Origin;
  setOrigin: (o?: Origin) => void;
  matchCount: number;
  current: PlaceLite | null;
  /** Bumped on each reveal so the map can fly even to the same place. */
  revealId: number;
  drawing: boolean;
  shuffle: PlaceLite[];
  kiwi: KiwiMsg;
  say: (m: KiwiMsg) => void;
  drawNext: () => void;
  select: (p: PlaceLite | null) => void;
  setStatus: (p: PlaceLite, status: UserStatus | null) => Promise<void>;
  /** Resolves true when something was unlocked (Kiwi already cheered). */
  checkIn: (p: PlaceLite, c: CheckIn) => Promise<boolean>;
  removeCheckIn: (p: PlaceLite) => Promise<void>;
  badges: BadgeState[];
  met: Set<string>;
  unlocks: Unlocks | null;
  clearUnlocks: () => void;
  progress: Progress;
  quests: QuestState[];
  outfit: string[];
  wearOutfit: (id: string) => void;
  /** Wardrobe items the user has unlocked. */
  unlocked: Set<string>;
};

const AppCtx = createContext<Ctx | null>(null);

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside provider');
  return c;
}

/** `hasTiers` is false for place data built before scoring existed: then
 *  every place counts, rather than none of them being a top pick. */
export function toDrawFilters(f: FilterState, hasTiers = true): DrawFilters {
  const buckets = { short: [0, 60], half: [60, 240], day: [240, 1440], multi: [1440, Infinity] } as const;
  const { duration, ...rest } = hasTiers ? f : { ...f, tier: 'all' as const };
  return duration ? { ...rest, duration: { min: buckets[duration][0], max: buckets[duration][1] } } : rest;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState<PlaceIndex | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [user, setUser] = useState<Map<string, UserPlace>>(new Map());
  const [draws, setDraws] = useState<DrawLog[]>([]);
  const [filters, setFiltersState] = useState<FilterState>(() => readJSON(FILTER_KEY, DEFAULT_FILTERS));
  const [origin, setOriginState] = useState<Origin | undefined>(() => {
    const o = readJSON<Origin | null>(ORIGIN_KEY, null);
    return o && o.kind === 'city' ? o : undefined; // GPS fixes go stale, re-ask
  });
  const [current, setCurrent] = useState<PlaceLite | null>(null);
  const [revealId, setRevealId] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const [shuffle, setShuffle] = useState<PlaceLite[]>([]);
  const [kiwi, say] = useState<KiwiMsg>({ key: 'kiwi.hello' });
  const timer = useRef<number | undefined>(undefined);
  const [unlocks, setUnlocks] = useState<Unlocks | null>(null);
  const [outfit, setOutfit] = useState<string[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(OUTFIT_KEY) ?? '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    loadIndex()
      .then(setIndex)
      .catch(() => setLoadError(true));
    loadUserPlaces().then((all) => setUser(new Map(all.map((u) => [u.placeId, u]))));
    loadRecentDraws().then(setDraws);
    return () => window.clearTimeout(timer.current);
  }, []);

  const setFilters = useCallback((f: FilterState) => {
    setFiltersState(f);
    writeJSON(FILTER_KEY, f);
  }, []);

  const setOrigin = useCallback((o?: Origin) => {
    setOriginState(o);
    writeJSON(ORIGIN_KEY, o?.kind === 'city' ? o : undefined);
  }, []);

  const drawCtx = useMemo(
    () => ({ places: index?.places ?? [], user, recentDraws: draws, origin }),
    [index, user, draws, origin],
  );

  const hasTiers = useMemo(() => !!index?.places.some((p) => p.tier), [index]);
  const matchCount = useMemo(
    () => candidates(toDrawFilters(filters, hasTiers), drawCtx).length,
    [filters, hasTiers, drawCtx],
  );

  const drawNext = useCallback(() => {
    if (!index || drawing) return;
    const f = toDrawFilters(filters, hasTiers);
    const result = draw(f, drawCtx);
    if (!result.ok) {
      setCurrent(null);
      say({ key: `kiwi.relax_${result.relax ?? 'none'}` satisfies `kiwi.relax_${RelaxHint | 'none'}` });
      return;
    }
    const pool = candidates(f, drawCtx);
    setShuffle(Array.from({ length: 8 }, () => pool[Math.floor(Math.random() * pool.length)]));
    setDrawing(true);
    say({ key: 'kiwi.thinking' });
    const log = { placeId: result.place.id, drawnAt: new Date().toISOString() };
    void addDraw(log);
    setDraws((d) => [...d, log]);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setDrawing(false);
      setCurrent(result.place);
      setRevealId((n) => n + 1);
      say({ key: `kiwi.suggest_${result.place.type}`, params: { name: result.place.name } });
    }, DRAW_ANIM_MS);
  }, [index, drawing, filters, hasTiers, drawCtx]);

  const select = useCallback((p: PlaceLite | null) => {
    setCurrent(p);
    if (p) setRevealId((n) => n + 1);
  }, []);

  const save = useCallback(async (up: UserPlace) => {
    setUser((m) => new Map(m).set(up.placeId, up));
    await putUserPlace(up);
  }, []);

  const setStatus = useCallback(
    async (p: PlaceLite, status: UserStatus | null) => {
      if (status === null) {
        setUser((m) => {
          const n = new Map(m);
          n.delete(p.id);
          return n;
        });
        await deleteUserPlace(p.id);
        return;
      }
      const prev = user.get(p.id);
      // keep check-in details if someone marks a visited place as want again
      await save({ ...prev, placeId: p.id, status, updatedAt: new Date().toISOString() });
    },
    [user, save],
  );

  const badgeCtx = useCallback(
    (u: Map<string, UserPlace>) => ({
      user: [...u.values()],
      byId: index?.byId ?? new Map(),
      regions: index?.regions ?? {},
      animals: ANIMAL_BY_ID,
    }),
    [index],
  );
  const badges = useMemo(() => badgeStates(badgeCtx(user)), [badgeCtx, user]);
  const met = useMemo(() => metAnimals(user.values()), [user]);
  const progress = useMemo(() => progressOf(badgeCtx(user)), [badgeCtx, user]);
  const quests = useMemo(() => weekQuests(badgeCtx(user), weekStart(todayISO())), [badgeCtx, user]);
  const unlocked = useMemo(() => unlockedItems(badgeCtx(user), progress.level), [badgeCtx, user, progress.level]);
  // only wear what is still unlocked, in case check-ins were removed
  const worn = useMemo(() => outfit.filter((id) => unlocked.has(id)), [outfit, unlocked]);
  const wearOutfit = useCallback((id: string) => {
    setOutfit((w) => {
      const next = toggleItem(w, id);
      writeJSON(OUTFIT_KEY, next);
      return next;
    });
  }, []);

  const checkIn = useCallback(
    async (p: PlaceLite, c: CheckIn) => {
      // drawn and visited on the same day counts as a lucky draw
      const lucky = draws.some((d) => d.placeId === p.id && todayISO(new Date(d.drawnAt)) === c.visitedOn);
      const up: UserPlace = {
        placeId: p.id,
        status: 'visited',
        ...c,
        seen: c.seen?.length ? c.seen : undefined,
        lucky: lucky || user.get(p.id)?.lucky || undefined,
        updatedAt: new Date().toISOString(),
      };
      const firstVisit = user.get(p.id)?.status !== 'visited';
      const next = new Map(user).set(p.id, up);
      const newAnimals = [...metAnimals(next.values())].filter((a) => !met.has(a));
      const newBadges = levelUps(badges, badgeStates(badgeCtx(next)));
      const doneBefore = completedQuests(badgeCtx(user));
      const newQuests = [...completedQuests(badgeCtx(next))]
        .filter((q) => !doneBefore.has(q))
        .map((q) => q.split(':')[1]);
      const after = progressOf(badgeCtx(next));
      const levelUp = after.level > progress.level ? after.level : undefined;
      const newOutfits = [...unlockedItems(badgeCtx(next), after.level)].filter((id) => !unlocked.has(id));
      const visitedRegion = (m: Map<string, UserPlace>) =>
        [...m.values()].some((u) => u.status === 'visited' && index?.byId.get(u.placeId)?.region === p.region);
      const souvenir = visitedRegion(user) ? undefined : p.region;
      await save(up);
      const news =
        newAnimals.length + newBadges.length + newQuests.length + newOutfits.length + (levelUp ? 1 : 0) + (souvenir ? 1 : 0);
      if (firstVisit || news) {
        setUnlocks({
          stamp: firstVisit ? p : undefined,
          visitedOn: c.visitedOn,
          animals: newAnimals,
          badges: newBadges,
          quests: newQuests,
          level: levelUp,
          outfits: newOutfits,
          souvenir,
        });
        const rare = newAnimals.find((a) => ANIMAL_BY_ID.get(a)?.rarity === 'rare');
        if (rare) say({ key: 'kiwi.rare', params: { name: ANIMAL_BY_ID.get(rare)!.mi } });
        else if (levelUp) say({ key: 'kiwi.levelUp', params: { level: levelUp } });
        else if (news) say({ key: 'kiwi.unlock' });
        else say({ key: 'kiwi.visited' });
        return true;
      }
      return false;
    },
    [save, draws, user, met, badges, badgeCtx, progress.level, unlocked, index],
  );

  const removeCheckIn = useCallback(
    async (p: PlaceLite) => {
      await setStatus(p, null);
    },
    [setStatus],
  );

  const value: Ctx = {
    index,
    loadError,
    user,
    filters,
    setFilters,
    origin,
    setOrigin,
    matchCount,
    current,
    revealId,
    drawing,
    shuffle,
    kiwi,
    say,
    drawNext,
    select,
    setStatus,
    checkIn,
    removeCheckIn,
    badges,
    met,
    unlocks,
    clearUnlocks: () => setUnlocks(null),
    progress,
    quests,
    outfit: worn,
    wearOutfit,
    unlocked,
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
