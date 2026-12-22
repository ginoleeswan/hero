import { choose, dealFight, type Source } from '../../../src/lib/matchmaker/deal';
import type { Known } from '../../../src/lib/matchmaker/deck';
import type { PickedHero } from '../../../src/lib/matchmaker/types';

const hero = (id: string, alignment: string | null = null): Known => ({ id, name: id, alignment });
const heroes = (ids: string) => [...ids].map((id) => hero(id));
const ids = (list: PickedHero[]) => list.map((h) => h.id).join('');

/** The same "random" numbers every time. */
const dice = (seed = 1) => {
  let n = seed;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
};
const source = (over: Partial<Source> = {}): Source => ({
  famous: async () => [...heroes('abcdefgh'), hero('V', 'bad'), hero('W', 'bad')],
  related: async () => [],
  spare: heroes('0123456789'),
  hasFigure: () => true,
  random: dice(),
  ...over,
});
const table = (size: 1 | 2 | 3 | 5, a = '', b = '') => ({ size, a: heroes(a), b: heroes(b) });

describe('choose', () => {
  it('uses up one group before it starts the next', () => {
    const taken = new Set<string>(['b']);
    const got = choose(3, [heroes('ab'), heroes('cdef')], taken, dice());
    expect(got[0].id).toBe('a');
    expect(got).toHaveLength(3);
    expect(got.every((h) => taken.has(h.id))).toBe(true);
  });

  it('is not the same every time', () => {
    const deals = [1, 2, 3, 4, 5, 6].map((n) =>
      ids(choose(3, [heroes('abcdefgh')], new Set(), dice(n))),
    );
    expect(new Set(deals).size).toBeGreaterThan(1);
  });
});

describe('dealFight', () => {
  it('fills every open seat and never repeats anybody', async () => {
    for (let seed = 1; seed < 40; seed++) {
      const t = table(5, 'a', 'bc');
      const got = await dealFight(t, source({ random: dice(seed) }));
      expect([got.a.length, got.b.length]).toEqual([4, 3]);
      expect(new Set([...t.a, ...t.b, ...got.a, ...got.b].map((h) => h.id)).size).toBe(10);
    }
  });

  it('puts an enemy of yours across from you, and friends beside each of them', async () => {
    const circles: Record<string, Known[]> = {
      'a enemy': heroes('x'),
      'a teammate': heroes('mn'),
      'x teammate': heroes('yz'),
    };
    const related: Source['related'] = async (id, kind) => circles[`${id} ${kind}`] ?? [];
    const got = await dealFight(table(3, 'a'), source({ related }));
    expect([...ids(got.a)].sort().join('')).toBe('mn');
    expect(got.b[0].id).toBe('x');
    expect([...ids(got.b.slice(1))].sort().join('')).toBe('yz');
  });

  it('finds a famous villain when it knows of no enemies', async () => {
    for (let seed = 1; seed < 10; seed++) {
      const got = await dealFight(table(1, 'a'), source({ random: dice(seed) }));
      expect('VW').toContain(ids(got.b));
    }
  });

  it('only calls up people who can stand on the stage', async () => {
    const related: Source['related'] = async () => heroes('xy');
    const got = await dealFight(
      table(2),
      source({ related, hasFigure: (id) => 'abcd'.includes(id) }),
    );
    expect([...ids(got.a), ...ids(got.b)].sort().join('')).toBe('abcd');
  });

  it('still has a fight when nothing can be fetched', async () => {
    const down = () => Promise.reject(new Error('offline'));
    const got = await dealFight(table(5), source({ famous: down, related: down }));
    expect([got.a.length, got.b.length]).toEqual([5, 5]);
  });

  it('has nothing to do in a full fight', async () => {
    const famous = jest.fn(source().famous);
    expect(await dealFight(table(1, 'a', 'b'), source({ famous }))).toEqual({ a: [], b: [] });
    expect(famous).not.toHaveBeenCalled();
  });
});
