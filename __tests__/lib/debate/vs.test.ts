import { VS_KINDS, nextVs, vsOrder, vsOrderFor } from '../../../src/lib/debate/vs';
import type { Fighter } from '../../../src/lib/clash/clash';

describe('which VS a fight gets', () => {
  it('is made of whatever the two of them are best at', () => {
    expect(vsOrder({ strength: 190, speed: 80 }, 'a')[0]).toBe('stone');
    expect(vsOrder({ skill: 170, brains: 120 }, 'a')[0]).toBe('blade');
    expect(vsOrder({ power: 200, toughness: 199 }, 'a').slice(0, 2)).toEqual(['lava', 'steel']);
  });

  it('always has all five to fall back on', () => {
    for (const seed of ['38-185', '172-309', '']) {
      expect([...vsOrder({ speed: 90 }, seed)].sort()).toEqual([...VS_KINDS].sort());
      expect([...vsOrder({}, seed)].sort()).toEqual([...VS_KINDS].sort());
    }
  });

  it('gives the same fight the same order every time', () => {
    expect(vsOrder({ power: 50, skill: 50 }, '38-185')).toEqual(
      vsOrder({ power: 50, skill: 50 }, '38-185'),
    );
  });

  it('is not always the same one when nobody has any numbers', () => {
    const firsts = Array.from({ length: 40 }, (_, i) => vsOrder({}, `${i}-${i + 1}`)[0]);
    expect(new Set(firsts).size).toBeGreaterThan(3);
  });

  it('adds up everybody on both teams', () => {
    const fighter = (id: string, stats: number[]) => ({ id, stats }) as unknown as Fighter;
    const order = vsOrderFor(
      [fighter('a', [10, 0, 0, 0, 0, 60]), fighter('b', [10, 0, 0, 0, 0, 60])],
      [fighter('c', [90, 0, 0, 0, 0, 10])],
    );
    expect(order[0]).toBe('blade');
  });

  it('never shows the same one twice running', () => {
    const order = vsOrder({ strength: 200, power: 10 }, 'x');
    let before = nextVs(order);
    for (let i = 0; i < 12; i++) {
      const now = nextVs(order);
      expect(now).not.toBe(before);
      before = now;
    }
  });
});
