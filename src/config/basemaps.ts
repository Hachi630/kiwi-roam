import type { StyleSpecification } from 'maplibre-gl';

/** All basemap URLs live here so the provider can be swapped in one place. */

export type BasemapId = 'cozy' | 'topo' | 'aerial';

const LINZ_KEY: string = import.meta.env.VITE_LINZ_KEY ?? '';

export const ATTRIBUTION =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> · ' +
  '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · ' +
  '<a href="https://www.linz.govt.nz/data/licensing-and-using-data/attributing-linz-data" target="_blank" rel="noopener">LINZ (CC BY 4.0)</a> · ' +
  '<a href="https://www.doc.govt.nz" target="_blank" rel="noopener">DOC</a>';

export const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export const hasLinzKey = LINZ_KEY.length > 0;

export function aerialTileUrl(z: number, x: number, y: number): string {
  return `https://basemaps.linz.govt.nz/v1/tiles/aerial/WebMercatorQuad/${z}/${x}/${y}.webp?api=${LINZ_KEY}`;
}

export function basemapStyle(id: BasemapId): string | StyleSpecification {
  switch (id) {
    case 'topo':
      return `https://basemaps.linz.govt.nz/v1/styles/topographic-v2.json?api=${LINZ_KEY}`;
    case 'aerial':
      return {
        version: 8,
        // glyphs are needed for our cluster labels
        glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
        sources: {
          aerial: {
            type: 'raster',
            tiles: [`https://basemaps.linz.govt.nz/v1/tiles/aerial/WebMercatorQuad/{z}/{x}/{y}.webp?api=${LINZ_KEY}`],
            tileSize: 256,
            maxzoom: 21,
          },
        },
        layers: [{ id: 'aerial', type: 'raster', source: 'aerial' }],
      };
    default:
      return OPENFREEMAP_STYLE;
  }
}

/** Basemaps the user can pick. LINZ ones only appear when a key is set. */
export const availableBasemaps: BasemapId[] = hasLinzKey ? ['cozy', 'topo', 'aerial'] : ['cozy'];

/** Font stack that exists on every style we use (for cluster counts). */
export const LABEL_FONT = ['Noto Sans Bold'];
