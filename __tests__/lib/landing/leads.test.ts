import { existsSync } from 'node:fs';
import { circleData } from '../../../src/lib/landing/circleData';
import { figureOf } from '../../../src/lib/game/figures';
import { looksOf } from '../../../src/lib/debate/stand';
import { leadFor, LEADS } from '../../../src/lib/landing/leads';
import { isHeld } from '../../../src/lib/landing/frame';
import { EVERYONE } from '../../../src/lib/landing/story';

jest.mock('../../../src/lib/supabase', () => ({ supabase: {} }));

const cut = (id: string) =>
  figureOf(id) !== null && existsSync(`public/backup/figure/${encodeURIComponent(id)}.avif`);

describe('whose day it is', () => {
  it('is somebody else tomorrow, and everybody gets a turn', () => {
    const days = LEADS.map((_, i) => leadFor(`2026-12-${23 + i}`).key);
    expect(new Set(days).size).toBe(LEADS.length);
    expect(leadFor('2027-01-01').key).not.toBe(leadFor('2026-12-31').key);
    expect(leadFor('2026-12-23')).toBe(leadFor('2026-12-23'));
  });

  it('can be asked for by name, and nonsense is ignored', () => {
    expect(leadFor('2026-12-23', 'magneto').name).toBe('Magneto');
    expect(leadFor('2026-12-23', 'nobody')).toBe(leadFor('2026-12-23'));
  });
});

describe.each(LEADS.map((lead) => [lead.name, lead] as const))('%s', (_name, lead) => {
  it('has a cut-out for everybody in the story, painted looking the way it needs', () => {
    const all = [
      lead.id,
      ...lead.crowd.flatMap(({ left, right }) => [...left, ...right].map((s) => s.id)),
      ...lead.known.map(([id]) => id),
      ...lead.chain.map(([id]) => id),
      ...lead.family.tall.map(([id]) => id),
      ...lead.family.wide.map(([id]) => id),
    ];
    for (const id of all) expect({ id, cut: cut(id) }).toEqual({ id, cut: true });
    expect(looksOf(lead.id)).toBe('right');
  });

  it('goes round and comes back, and says what each of them did', () => {
    expect(lead.chain).toHaveLength(4);
    expect(lead.chain[3][0]).toBe(lead.id);
    expect(lead.chain.slice(0, 3).map(([id]) => id)).toEqual(
      lead.known.slice(0, 3).map(([id]) => id),
    );
    for (const [, , did] of lead.chain) expect(did).toMatch(/^[A-Z].+\.$/);
  });

  it('knows seven different people, and only says that they know each other', () => {
    const ids = lead.known.map(([id]) => id);
    expect(new Set(ids).size).toBe(7);
    expect(ids).not.toContain(lead.id);
    for (const pair of lead.also) for (const id of pair) expect(ids).toContain(id);
  });

  it('has three facts, six numbers, and posters to go all the way round', () => {
    expect(lead.facts).toHaveLength(3);
    expect(lead.stats).toHaveLength(6);
    expect(lead.films).toHaveLength(8);
    expect(new Set(lead.films.map((f) => f.id)).size).toBe(8);
  });

  it('steps out from the right, nearest the middle, whatever the screen', () => {
    expect(lead.crowd.map(({ left, right }) => [left.length, right.length])).toEqual([
      [2, 2],
      [3, 3],
      [4, 4],
    ]);
    for (const { left, right } of lead.crowd) {
      expect(right[0].id).toBe(lead.id);
      expect(new Set([...left, ...right].map((s) => s.id)).size).toBe(left.length * 2);
    }
  });

  it('is on the wall, and somebody else is in the middle of what comes after', () => {
    expect(EVERYONE.map(([id]) => id)).toContain(lead.id);
    expect(isHeld(lead.id)).toBe(false);
    expect(lead.next.id).not.toBe(lead.id);
    expect(circleData.people.get(lead.next.id)?.name).toBe(lead.next.name);
    const [friends, enemies] = circleData.circles[lead.next.id];
    for (const side of [friends, enemies]) {
      expect(side.length).toBeGreaterThanOrEqual(3);
      for (const [id] of side.slice(0, 3)) expect({ id, cut: cut(id) }).toEqual({ id, cut: true });
    }
  });
});
