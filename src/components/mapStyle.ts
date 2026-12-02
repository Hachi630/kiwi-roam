import type { Map as MLMap } from 'maplibre-gl';
import { colors, typeColors, typeIcons } from '../theme/tokens';
import { PLACE_TYPES, type PlaceType } from '../types';

/** Recolour OpenFreeMap liberty into the cozy island palette. */
export function applyCozyColors(map: MLMap) {
  const has = (id: string) => !!map.getLayer(id);
  if (has('background'))
    map.setPaintProperty('background', 'background-color', [
      'interpolate',
      ['linear'],
      ['zoom'],
      4,
      colors.land,
      9,
      '#B5DFA0',
      13,
      '#E6F2D6',
    ]);
  if (has('water')) {
    map.setPaintProperty('water', 'fill-color', colors.sea);
    // sand shoreline: a thick line under the water fill, so only the
    // landward half shows and tile seams stay hidden under the water
    if (!has('cozy-coast'))
      map.addLayer(
        {
          id: 'cozy-coast',
          type: 'line',
          source: 'openmaptiles',
          'source-layer': 'water',
          filter: ['!=', ['get', 'class'], 'river'],
          paint: {
            'line-color': colors.sand,
            'line-width': ['interpolate', ['linear'], ['zoom'], 4, 2, 9, 6, 14, 14],
          },
        },
        'water',
      );
  }
  for (const id of ['waterway_river', 'waterway_other', 'waterway_tunnel'])
    if (has(id)) map.setPaintProperty(id, 'line-color', '#6CC4D4');
  if (has('park')) map.setPaintProperty('park', 'fill-color', '#A8DC96');
  if (has('landcover_wood')) map.setPaintProperty('landcover_wood', 'fill-color', 'hsla(110,45%,62%,0.55)');
  if (has('landcover_grass')) map.setPaintProperty('landcover_grass', 'fill-color', 'hsla(100,45%,72%,0.6)');
  if (has('landcover_sand')) map.setPaintProperty('landcover_sand', 'fill-color', colors.sand);
}

export type IconState = 'normal' | 'visited' | 'want';

export function iconId(type: PlaceType, state: IconState) {
  return `kr-${type}-${state}`;
}

/** Badge images: white circle + type icon, candy lip underneath. */
export function addPlaceImages(map: MLMap) {
  const ratio = 2;
  const W = 34;
  const H = 38;
  for (const type of PLACE_TYPES) {
    for (const state of ['normal', 'visited', 'want'] as IconState[]) {
      const id = iconId(type, state);
      if (map.hasImage(id)) continue;
      const c = document.createElement('canvas');
      c.width = W * ratio;
      c.height = H * ratio;
      const g = c.getContext('2d')!;
      g.scale(ratio, ratio);
      const cx = W / 2;
      const cy = 17;
      const r = 13;
      if (state === 'want') {
        g.beginPath();
        g.arc(cx, cy, r + 3, 0, Math.PI * 2);
        g.fillStyle = colors.want;
        g.fill();
      }
      g.beginPath();
      g.arc(cx, cy + 3, r, 0, Math.PI * 2);
      g.fillStyle = '#C9BC9E';
      g.fill();
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = state === 'visited' ? colors.visitedBg : '#FFFFFF';
      g.fill();
      g.save();
      g.translate(cx - 8, cy - 8);
      g.fillStyle = state === 'visited' ? colors.visitedIcon : typeColors[type];
      g.fill(new Path2D(typeIcons[type]));
      g.restore();
      map.addImage(id, g.getImageData(0, 0, c.width, c.height), { pixelRatio: ratio });
    }
  }
}

/** Soft cloud puffs tiled over the fog. */
export function addCloudPattern(map: MLMap) {
  if (map.hasImage('kr-cloud')) return;
  const size = 160;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const puff = (x: number, y: number, r: number) => {
    for (const [dx, dy, k] of [
      [0, 0, 1],
      [-r * 0.9, r * 0.25, 0.7],
      [r * 0.9, r * 0.25, 0.75],
      [-r * 0.3, -r * 0.45, 0.75],
      [r * 0.45, -r * 0.35, 0.65],
    ]) {
      g.beginPath();
      g.arc(x + dx, y + dy, r * k, 0, Math.PI * 2);
      g.fill();
    }
  };
  g.fillStyle = 'rgba(255,255,255,0.9)';
  puff(44, 46, 16);
  puff(122, 108, 20);
  g.fillStyle = 'rgba(255,255,255,0.6)';
  puff(118, 30, 10);
  puff(36, 128, 12);
  map.addImage('kr-cloud', g.getImageData(0, 0, size, size), { pixelRatio: 2 });
}

/** First font used by the style's own labels, so cluster counts render on any basemap. */
export function styleFont(map: MLMap, fallback: string[]): string[] {
  const stacks: string[][] = [];
  for (const l of map.getStyle().layers ?? []) {
    if (l.type !== 'symbol') continue;
    const f = l.layout?.['text-font'];
    if (Array.isArray(f) && f.length && f.every((x) => typeof x === 'string')) stacks.push(f as string[]);
  }
  if (!stacks.length) return fallback;
  const plain = stacks.filter((s) => !s.some((x) => /italic/i.test(x)));
  return plain.find((s) => s.some((x) => /bold/i.test(x))) ?? plain[0] ?? stacks[0];
}
