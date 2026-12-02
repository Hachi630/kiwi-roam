import { Map as MLMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { basemapStyle } from '../config/basemaps';
import { applyCozyColors } from '../components/mapStyle';
import type { PlaceLite } from '../types';

setWorkerUrl(workerUrl);

/** Cover size in CSS pixels; the card crops it with object-fit. */
const W = 640;
const H = 360;
const TIMEOUT_MS = 12000;

// beaches and parks are big, a waterfall or lookout is a point
const ZOOM: Record<PlaceLite['type'], number> = { hike: 14, beach: 14, park: 14.5, sight: 15, falls: 15 };

const cache = new Map<string, Promise<string>>();
let mapReady: Promise<MLMap> | null = null;
let queue: Promise<unknown> = Promise.resolve();

/** One hidden map renders every cover in turn, so the page never holds more
 *  than one extra WebGL context. */
function getMap(): Promise<MLMap> {
  mapReady ??= new Promise((resolve, reject) => {
    const box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    Object.assign(box.style, { position: 'fixed', left: '-10000px', top: '0', width: `${W}px`, height: `${H}px` });
    document.body.appendChild(box);
    const map = new MLMap({
      container: box,
      style: basemapStyle('cozy'),
      center: [174.76, -36.85],
      zoom: 14,
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
      pixelRatio: Math.min(2, window.devicePixelRatio || 1),
      canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true },
    });
    map.once('load', () => {
      applyCozyColors(map);
      resolve(map);
    });
    map.once('error', (e) => {
      if (!map.loaded()) {
        mapReady = null;
        reject(e.error);
      }
    });
  });
  return mapReady;
}

function snapshot(map: MLMap, place: PlaceLite): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('mini map timed out')), TIMEOUT_MS);
    map.once('idle', () => {
      window.clearTimeout(timer);
      try {
        resolve(map.getCanvas().toDataURL('image/webp', 0.85));
      } catch (e) {
        reject(e);
      }
    });
    map.jumpTo({ center: [place.lng, place.lat], zoom: ZOOM[place.type] });
    map.triggerRepaint();
  });
}

/** A cozy-styled map picture centred on the place, as a data URL. */
export function miniMapImage(place: PlaceLite): Promise<string> {
  let p = cache.get(place.id);
  if (!p) {
    p = (queue = queue.catch(() => {}).then(async () => snapshot(await getMap(), place))) as Promise<string>;
    p.catch(() => cache.delete(place.id));
    cache.set(place.id, p);
  }
  return p;
}
