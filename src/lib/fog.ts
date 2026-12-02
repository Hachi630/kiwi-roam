import polygonClipping, { type MultiPolygon, type Ring } from 'polygon-clipping';
import { haversineKm } from './draw';

/** Fog clears this far around each check-in. */
export const FOG_RADIUS_KM = 6;

/** The fogged area: everything inside the map bounds. */
export const FOG_BOUNDS: [number, number, number, number] = [150, -55, 195, -28];

/** Approximate circle on the sphere as a closed lng/lat ring. */
export function circleRing(lng: number, lat: number, km: number, steps = 40): Ring {
  const dLat = km / 111.32;
  const dLng = km / (111.32 * Math.cos((lat * Math.PI) / 180));
  const ring: Ring = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * 2 * Math.PI;
    ring.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  ring.push(ring[0]);
  return ring;
}

type Pt = { lat: number; lng: number };

/** Fog polygon with holes around the given places (overlapping holes merged). */
export function fogGeometry(points: Pt[], km = FOG_RADIUS_KM): MultiPolygon {
  const [w, s, e, n] = FOG_BOUNDS;
  const rect: Ring = [
    [w, s],
    [e, s],
    [e, n],
    [w, n],
    [w, s],
  ];
  if (!points.length) return [[rect]];
  const circles = points.map((p) => [circleRing(p.lng, p.lat, km)]);
  const cleared = polygonClipping.union(circles[0], ...circles.slice(1));
  return polygonClipping.difference([rect], cleared);
}

export type LandCells = { cellDeg: number; cells: [number, number][] };

/** Land cells with a check-in inside them or within the fog radius of their centre. */
export function exploredCells(land: LandCells, points: Pt[], km = FOG_RADIUS_KM): number {
  if (!points.length) return 0;
  const half = land.cellDeg / 2;
  let n = 0;
  for (const [lng, lat] of land.cells) {
    const hit = points.some(
      (p) =>
        (Math.abs(p.lng - lng) <= half && Math.abs(p.lat - lat) <= half) || haversineKm({ lat, lng }, p) <= km,
    );
    if (hit) n++;
  }
  return n;
}

let cellsPromise: Promise<LandCells> | null = null;

export function loadLandCells(): Promise<LandCells> {
  cellsPromise ??= fetch('/places/land-cells.json').then((r) => {
    if (!r.ok) throw new Error(`land cells ${r.status}`);
    return r.json() as Promise<LandCells>;
  });
  cellsPromise.catch(() => (cellsPromise = null));
  return cellsPromise;
}
