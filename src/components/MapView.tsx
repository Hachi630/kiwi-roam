import { AttributionControl, GeoJSONSource, Map as MLMap, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
// MapLibre v6 resolves its worker relative to its own module, which breaks
// once Vite bundles it; point it at the self-contained worker file instead.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ATTRIBUTION, availableBasemaps, basemapStyle, LABEL_FONT, type BasemapId } from '../config/basemaps';
import { useApp } from '../state/AppState';
import { colors, typeColors, typeIcons } from '../theme/tokens';
import type { PlaceLite } from '../types';
import { addPlaceImages, applyCozyColors, iconId, styleFont, type IconState } from './mapStyle';

setWorkerUrl(workerUrl);

const NZ_CENTER: [number, number] = [172.8, -41.2];
const NZ_ZOOM = 4.4;
const SRC = 'kr-places';

type Props = { active: boolean };

export function MapView({ active }: Props) {
  const { t } = useTranslation();
  const { index, user, current, revealId, select } = useApp();
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const [basemap, setBasemap] = useState<BasemapId>('cozy');
  const basemapRef = useRef<BasemapId>('cozy');
  const [styleTick, setStyleTick] = useState(0);
  const selectRef = useRef(select);
  selectRef.current = select;
  const byIdRef = useRef(index?.byId);
  byIdRef.current = index?.byId;

  const data = useMemo(() => {
    return {
      type: 'FeatureCollection' as const,
      features: (index?.places ?? []).map((p) => {
        const s = user.get(p.id)?.status;
        const state: IconState = s === 'visited' ? 'visited' : s === 'want' ? 'want' : 'normal';
        return {
          type: 'Feature' as const,
          geometry: { type: 'Point' as const, coordinates: [p.lng, p.lat] },
          properties: { id: p.id, icon: iconId(p.type, state), rank: state === 'want' ? 2 : state === 'normal' ? 1 : 0 },
        };
      }),
    };
  }, [index, user]);
  const dataRef = useRef(data);
  dataRef.current = data;

  // create the map once
  useEffect(() => {
    if (!box.current) return;
    const map = new MLMap({
      container: box.current,
      style: basemapStyle('cozy'),
      center: NZ_CENTER,
      zoom: NZ_ZOOM,
      attributionControl: false,
      maxBounds: [
        [150, -55],
        [195, -28],
      ],
    });
    map.addControl(new AttributionControl({ customAttribution: ATTRIBUTION, compact: false }), 'bottom-left');
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;
    if (import.meta.env.DEV) (window as unknown as { __map: MLMap }).__map = map;

    map.on('click', 'kr-clusters', async (e) => {
      const f = e.features?.[0];
      if (!f) return;
      const src = map.getSource(SRC) as GeoJSONSource;
      const zoom = await src.getClusterExpansionZoom(f.properties.cluster_id as number);
      map.easeTo({ center: (f.geometry as { coordinates: [number, number] }).coordinates, zoom });
    });
    map.on('click', 'kr-places', (e) => {
      const id = e.features?.[0]?.properties.id as string | undefined;
      const p = id ? byIdRef.current?.get(id) : undefined;
      if (p) selectRef.current(p);
    });
    for (const layer of ['kr-clusters', 'kr-places']) {
      map.on('mouseenter', layer, () => (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', layer, () => (map.getCanvas().style.cursor = ''));
    }
    map.on('style.load', () => setStyleTick((n) => n + 1));

    const ro = new ResizeObserver(() => map.resize());
    ro.observe(box.current);
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // (re)install our layers after every style load. Runs on styleTick only:
  // the new style is not loaded yet when the basemap state changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || styleTick === 0) return;
    if (basemapRef.current === 'cozy') applyCozyColors(map);
    addPlaceImages(map);
    if (!map.getSource(SRC)) {
      map.addSource(SRC, {
        type: 'geojson',
        data: dataRef.current,
        cluster: true,
        clusterRadius: 44,
        clusterMaxZoom: 12,
      });
      map.addLayer({
        id: 'kr-clusters',
        type: 'circle',
        source: SRC,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': colors.panel,
          'circle-radius': ['step', ['get', 'point_count'], 15, 20, 19, 100, 24, 500, 29],
          'circle-stroke-width': 3,
          'circle-stroke-color': colors.primarySoft,
        },
      });
      map.addLayer({
        id: 'kr-cluster-count',
        type: 'symbol',
        source: SRC,
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': styleFont(map, LABEL_FONT),
          'text-size': 13,
          'text-allow-overlap': true,
        },
        paint: { 'text-color': colors.ink },
      });
      map.addLayer({
        id: 'kr-places',
        type: 'symbol',
        source: SRC,
        filter: ['!', ['has', 'point_count']],
        layout: {
          'icon-image': ['get', 'icon'],
          'icon-allow-overlap': true,
          'symbol-sort-key': ['-', 0, ['get', 'rank']],
        },
      });
    }
  }, [styleTick]);

  // keep marker states in sync with user data
  useEffect(() => {
    const src = mapRef.current?.getSource(SRC) as GeoJSONSource | undefined;
    src?.setData(data);
  }, [data, styleTick]);

  // selected place: bigger yellow badge + name label
  useEffect(() => {
    const map = mapRef.current;
    markerRef.current?.remove();
    markerRef.current = null;
    if (!map) return;
    // hide the regular badge under the highlighted one
    if (map.getLayer('kr-places'))
      map.setFilter(
        'kr-places',
        current ? ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'id'], current.id]] : ['!', ['has', 'point_count']],
      );
    if (!current) return;
    markerRef.current = new Marker({ element: selectedEl(current), anchor: 'center' })
      .setLngLat([current.lng, current.lat])
      .addTo(map);
  }, [current, styleTick]);

  // fly to every new reveal
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !current || revealId === 0) return;
    map.flyTo({ center: [current.lng, current.lat], zoom: Math.max(map.getZoom(), 13.5), speed: 1.6 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealId]);

  // the container may have been hidden (mobile tabs)
  useEffect(() => {
    if (active) mapRef.current?.resize();
  }, [active]);

  const switchBasemap = (id: BasemapId) => {
    if (id === basemap || !mapRef.current) return;
    setBasemap(id);
    basemapRef.current = id;
    mapRef.current.setStyle(basemapStyle(id), { diff: false });
  };

  return (
    <div className="map-wrap">
      <div ref={box} className="map-canvas" />
      {availableBasemaps.length > 1 && (
        <div className="basemap-switch" role="group" aria-label={t('map.basemap')}>
          {availableBasemaps.map((id) => (
            <button key={id} type="button" aria-pressed={basemap === id} onClick={() => switchBasemap(id)}>
              {t(`map.basemap_${id}`)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function selectedEl(p: PlaceLite): HTMLElement {
  const el = document.createElement('div');
  el.className = 'sel-marker';
  el.innerHTML = `
    <div class="sel-label"></div>
    <div class="sel-badge"><svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="${typeIcons[p.type]}" fill="${typeColors[p.type]}"/></svg></div>`;
  el.querySelector('.sel-label')!.textContent = p.name;
  return el;
}
