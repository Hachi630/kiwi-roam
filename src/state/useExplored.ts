import { useEffect, useMemo, useState } from 'react';
import { exploredCells, loadLandCells, type LandCells } from '../lib/fog';
import type { PlaceLite } from '../types';
import { useApp } from './AppState';

/** Places the user has checked in at, for the fog and the passport. */
export function useVisitedPlaces(): PlaceLite[] {
  const { index, user } = useApp();
  return useMemo(() => {
    const out: PlaceLite[] = [];
    for (const u of user.values()) {
      if (u.status !== 'visited') continue;
      const p = index?.byId.get(u.placeId);
      if (p) out.push(p);
    }
    return out;
  }, [index, user]);
}

/** Share of New Zealand's land cells cleared of fog, as a percentage. */
export function useExplored(): { pct: number; cells: number; total: number } | null {
  const visited = useVisitedPlaces();
  const [land, setLand] = useState<LandCells | null>(null);
  useEffect(() => {
    loadLandCells()
      .then(setLand)
      .catch(() => {});
  }, []);
  return useMemo(() => {
    if (!land) return null;
    const cells = exploredCells(land, visited);
    return { cells, total: land.cells.length, pct: (cells / land.cells.length) * 100 };
  }, [land, visited]);
}

export function formatPct(pct: number): string {
  if (pct === 0) return '0';
  if (pct < 1) return pct.toFixed(2);
  if (pct < 10) return pct.toFixed(1);
  return Math.round(pct).toString();
}
