import { describe, expect, it } from 'vitest';
import type { UserPlace } from '../types';
import { backupFileName, makeBackup, mergePlaces, newDraws, parseBackup } from './backup';

const up = (placeId: string, status: UserPlace['status'], updatedAt: string): UserPlace => ({ placeId, status, updatedAt });

describe('backup', () => {
  it('round-trips through JSON', () => {
    const b = makeBackup(
      [up('a', 'visited', '2026-11-01T00:00:00Z')],
      [{ placeId: 'a', drawnAt: '2026-11-01T00:00:00Z' }],
      { 'kiwi-roam.outfit': '["scarf2"]' },
      new Date('2026-12-01T00:00:00Z'),
    );
    expect(parseBackup(JSON.stringify(b))).toEqual(b);
  });

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('hello')).toThrow('not-json');
    expect(() => parseBackup('{"app":"other","version":1,"places":[]}')).toThrow('not-backup');
  });

  it('drops broken entries and foreign settings', () => {
    const b = parseBackup(
      JSON.stringify({
        app: 'kiwi-roam',
        version: 1,
        places: [up('a', 'visited', '2026-11-01T00:00:00Z'), { placeId: 'b', status: 'eaten', updatedAt: 'x' }, null],
        draws: [{ placeId: 'a' }],
        settings: { 'kiwi-roam.lang': 'en', other: 'x' },
      }),
    );
    expect(b.places.map((p) => p.placeId)).toEqual(['a']);
    expect(b.draws).toEqual([]);
    expect(b.settings).toEqual({ 'kiwi-roam.lang': 'en' });
  });

  it('keeps the newer record of each place', () => {
    const current = [up('a', 'visited', '2026-11-10T00:00:00Z'), up('b', 'want', '2026-11-01T00:00:00Z')];
    const incoming = [up('a', 'want', '2026-11-05T00:00:00Z'), up('b', 'visited', '2026-11-20T00:00:00Z'), up('c', 'skip', '2026-11-02T00:00:00Z')];
    const { merged, changed } = mergePlaces(current, incoming);
    const byId = Object.fromEntries(merged.map((u) => [u.placeId, u.status]));
    expect(byId).toEqual({ a: 'visited', b: 'visited', c: 'skip' });
    expect(changed.map((u) => u.placeId)).toEqual(['b', 'c']);
  });

  it('skips draws already logged', () => {
    const d = { placeId: 'a', drawnAt: '2026-11-01T00:00:00Z' };
    expect(newDraws([d], [d, { placeId: 'b', drawnAt: d.drawnAt }])).toEqual([{ placeId: 'b', drawnAt: d.drawnAt }]);
  });

  it('names the file by date', () => {
    expect(backupFileName(new Date('2026-12-02T10:00:00Z'))).toBe('kiwi-roam-backup-2026-12-02.json');
  });
});
