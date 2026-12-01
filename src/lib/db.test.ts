import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { _resetForTests, addDraw, deleteUserPlace, loadRecentDraws, loadUserPlaces, putUserPlace } from './db';

beforeEach(async () => {
  await _resetForTests();
});

describe('db', () => {
  it('stores, updates and deletes user places', async () => {
    await putUserPlace({ placeId: 'a', status: 'want', updatedAt: '2026-12-01T00:00:00Z' });
    await putUserPlace({ placeId: 'a', status: 'visited', rating: 5, updatedAt: '2026-12-02T00:00:00Z' });
    await putUserPlace({ placeId: 'b', status: 'skip', updatedAt: '2026-12-02T00:00:00Z' });
    let all = await loadUserPlaces();
    expect(all).toHaveLength(2);
    expect(all.find((u) => u.placeId === 'a')).toMatchObject({ status: 'visited', rating: 5 });
    await deleteUserPlace('b');
    all = await loadUserPlaces();
    expect(all.map((u) => u.placeId)).toEqual(['a']);
  });

  it('prunes draws older than 30 days', async () => {
    await addDraw({ placeId: 'old', drawnAt: '2026-10-01T00:00:00Z' });
    await addDraw({ placeId: 'new', drawnAt: '2026-11-30T00:00:00Z' });
    const recent = await loadRecentDraws(new Date('2026-12-02T00:00:00Z'));
    expect(recent.map((d) => d.placeId)).toEqual(['new']);
  });
});
