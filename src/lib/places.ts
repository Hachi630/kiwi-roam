import type { Place, PlaceLite, RegionInfo } from '../types';

type Feature<P> = { geometry: { coordinates: [number, number] }; properties: P };
type Collection<P> = { features: Feature<P>[]; regions?: Record<string, RegionInfo> };

export type PlaceIndex = { places: PlaceLite[]; byId: Map<string, PlaceLite>; regions: Record<string, RegionInfo> };

export async function loadIndex(): Promise<PlaceIndex> {
  const res = await fetch('/places/index.geojson');
  if (!res.ok) throw new Error(`index ${res.status}`);
  const fc = (await res.json()) as Collection<Omit<PlaceLite, 'lat' | 'lng'>>;
  const places = fc.features.map((f) => ({
    ...f.properties,
    lng: f.geometry.coordinates[0],
    lat: f.geometry.coordinates[1],
  }));
  return { places, byId: new Map(places.map((p) => [p.id, p])), regions: fc.regions ?? {} };
}

const regionCache = new Map<string, Promise<Map<string, Place>>>();

function loadRegion(region: string) {
  let p = regionCache.get(region);
  if (!p) {
    p = fetch(`/places/${region}.geojson`)
      .then((r) => {
        if (!r.ok) throw new Error(`${region} ${r.status}`);
        return r.json() as Promise<Collection<Omit<Place, 'lat' | 'lng'>>>;
      })
      .then(
        (fc) =>
          new Map(
            fc.features.map((f) => [
              f.properties.id,
              { ...f.properties, lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] } as Place,
            ]),
          ),
      );
    p.catch(() => regionCache.delete(region));
    regionCache.set(region, p);
  }
  return p;
}

/** Full details (summary, difficulty, source link) for one place. */
export async function loadPlace(lite: PlaceLite): Promise<Place | undefined> {
  return (await loadRegion(lite.region)).get(lite.id);
}

export function navUrl(p: { lat: number; lng: number }) {
  return `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
}

/** Google Maps pin at the place. Searching by name fails for small reserves
 *  Google doesn't list, so use the coordinates (the official search URL). */
export function mapsUrl(p: { lat: number; lng: number }) {
  return `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
}
