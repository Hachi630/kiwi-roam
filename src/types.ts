export type PlaceType = 'hike' | 'beach' | 'park' | 'sight' | 'falls';
export const PLACE_TYPES: PlaceType[] = ['hike', 'beach', 'park', 'sight', 'falls'];

export type Difficulty = 'easy' | 'medium' | 'hard';

/** Compact place from index.geojson - enough for the map and the draw. */
export type PlaceLite = {
  id: string;
  name: string; // original English / te reo name, never translated
  type: PlaceType;
  lat: number;
  lng: number;
  region: string;
  durationMin?: number;
  /** 0-100, how worth visiting (Wikipedia views, forums, DOC...). */
  score?: number;
  /** 'top' = best picks, 'rec' = recommended, absent = everything else. */
  tier?: 'top' | 'rec';
};

/** A reason a place is worth the trip, shown on its card. */
export type WhyReason =
  | { k: 'greatWalk' }
  | { k: 'guide'; zh: string; en: string }
  | { k: 'wikiViews'; v: number }
  | { k: 'highlights'; v: number };

export type PlacePhoto = { url: string; credit: string; licence: string; page?: string };

/** Full place from public/places/<region>.geojson. */
export type Place = PlaceLite & {
  island: 'N' | 'S';
  difficulty?: Difficulty;
  summary?: string;
  /** Sights inside this park, folded in by the data script. */
  highlights?: string[];
  /** Animal ids often seen nearby (iNaturalist), most sightings first. */
  wildlife?: string[];
  /** A real photo (DOC or Wikimedia Commons), with its credit. */
  photo?: PlacePhoto;
  /** First sentences of the English Wikipedia article, when there is one. */
  wiki?: { text: string; url: string };
  why?: WhyReason[];
  source: 'doc' | 'osm' | 'council';
  sourceUrl?: string;
};

export type UserStatus = 'want' | 'visited' | 'skip';

export type UserPlace = {
  placeId: string;
  status: UserStatus;
  rating?: 1 | 2 | 3 | 4 | 5;
  visitedOn?: string; // YYYY-MM-DD
  note?: string;
  /** Animal ids the user met on this visit. */
  seen?: string[];
  /** Checked in on the same day the place was drawn. */
  lucky?: boolean;
  updatedAt: string; // ISO, used for last-write-wins merge when syncing
};

export type DrawLog = { placeId: string; drawnAt: string };

export type RegionInfo = { name: string; island: 'N' | 'S' };
