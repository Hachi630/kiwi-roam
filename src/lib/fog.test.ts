import { describe, expect, it } from 'vitest';
import { circleRing, exploredCells, fogGeometry } from './fog';

describe('fog', () => {
  it('is one solid rectangle with no visits', () => {
    const g = fogGeometry([]);
    expect(g).toHaveLength(1);
    expect(g[0]).toHaveLength(1);
  });

  it('cuts one hole per separate visit and merges overlapping ones', () => {
    const akl = { lat: -36.85, lng: 174.76 };
    const chc = { lat: -43.53, lng: 172.63 };
    expect(fogGeometry([akl, chc])[0]).toHaveLength(3); // outer + 2 holes
    const nearAkl = { lat: -36.88, lng: 174.8 }; // ~5 km away, circles overlap
    expect(fogGeometry([akl, nearAkl])[0]).toHaveLength(2); // outer + 1 merged hole
  });

  it('makes closed circle rings of the right size', () => {
    const ring = circleRing(174.76, -36.85, 6);
    expect(ring[0]).toEqual(ring[ring.length - 1]);
    const latSpan = Math.max(...ring.map((p) => p[1])) - Math.min(...ring.map((p) => p[1]));
    expect(latSpan * 111.32).toBeCloseTo(12, 0);
  });

  it('counts land cells near check-ins', () => {
    const land = {
      cellDeg: 0.1,
      cells: [
        [174.75, -36.85],
        [174.95, -36.85],
        [172.65, -43.55],
      ] as [number, number][],
    };
    expect(exploredCells(land, [])).toBe(0);
    expect(exploredCells(land, [{ lat: -36.85, lng: 174.76 }])).toBe(1);
    expect(exploredCells(land, [{ lat: -36.85, lng: 174.76 }, { lat: -43.53, lng: 172.63 }])).toBe(2);
  });
});
