import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { DrawLog, UserPlace } from '../types';

interface KiwiDB extends DBSchema {
  userPlaces: { key: string; value: UserPlace };
  draws: { key: number; value: DrawLog; indexes: { drawnAt: string } };
}

const DB_NAME = 'kiwi-roam';
/** Draw logs older than this are pruned on load. */
const KEEP_DRAWS_DAYS = 30;

let dbPromise: Promise<IDBPDatabase<KiwiDB>> | null = null;

function db() {
  dbPromise ??= openDB<KiwiDB>(DB_NAME, 1, {
    upgrade(d) {
      d.createObjectStore('userPlaces', { keyPath: 'placeId' });
      const draws = d.createObjectStore('draws', { autoIncrement: true });
      draws.createIndex('drawnAt', 'drawnAt');
    },
  });
  return dbPromise;
}

export async function loadUserPlaces(): Promise<UserPlace[]> {
  return (await db()).getAll('userPlaces');
}

export async function putUserPlace(up: UserPlace): Promise<void> {
  await (await db()).put('userPlaces', up);
  void requestPersist();
}

/** Writes many records in one transaction (backup import). */
export async function putUserPlaces(ups: UserPlace[]): Promise<void> {
  const tx = (await db()).transaction('userPlaces', 'readwrite');
  await Promise.all([...ups.map((u) => tx.store.put(u)), tx.done]);
}

export async function addDraws(logs: DrawLog[]): Promise<void> {
  const tx = (await db()).transaction('draws', 'readwrite');
  await Promise.all([...logs.map((l) => tx.store.add(l)), tx.done]);
}

export async function loadAllDraws(): Promise<DrawLog[]> {
  return (await db()).getAll('draws');
}

let persistAsked = false;

/** Asks the browser not to evict our data when space runs low. Done on the
 *  first save rather than on load, as some browsers ask the user. */
export async function requestPersist(): Promise<boolean> {
  if (persistAsked || typeof navigator === 'undefined' || !navigator.storage?.persist) return false;
  persistAsked = true;
  try {
    return (await navigator.storage.persisted()) || (await navigator.storage.persist());
  } catch {
    return false;
  }
}

export async function deleteUserPlace(placeId: string): Promise<void> {
  await (await db()).delete('userPlaces', placeId);
}

export async function addDraw(log: DrawLog): Promise<void> {
  await (await db()).add('draws', log);
}

/** Returns recent draws and deletes anything older than KEEP_DRAWS_DAYS. */
export async function loadRecentDraws(now = new Date()): Promise<DrawLog[]> {
  const d = await db();
  const cutoff = new Date(now.getTime() - KEEP_DRAWS_DAYS * 86400_000).toISOString();
  const tx = d.transaction('draws', 'readwrite');
  let cursor = await tx.store.index('drawnAt').openCursor(IDBKeyRange.upperBound(cutoff, true));
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
  return d.getAll('draws');
}

/** Test helper. */
export async function _resetForTests() {
  if (dbPromise) (await dbPromise).close();
  dbPromise = null;
  await new Promise<void>((res, rej) => {
    const r = indexedDB.deleteDatabase(DB_NAME);
    r.onsuccess = () => res();
    r.onerror = () => rej(r.error);
  });
}
