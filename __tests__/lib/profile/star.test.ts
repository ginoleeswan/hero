import { benchOf, FAMOUS_STARS, panelArt } from '../../../src/lib/profile/star';

const who = (id: string) => ({ id, name: id });

describe('benchOf', () => {
  it('is never a short line', () => expect(benchOf([], null)).toHaveLength(8));
  it('has yours first, once each', () => {
    const line = benchOf([who('x'), FAMOUS_STARS[0], who('x')], null);
    expect(line.slice(0, 2).map((s) => s.id)).toEqual(['x', FAMOUS_STARS[0].id]);
    expect(new Set(line.map((s) => s.id)).size).toBe(line.length);
  });
  it('does not move anybody when one of them is picked', () => {
    const line = benchOf([], null);
    expect(benchOf([], line[4])).toEqual(line);
  });
  it('has room for somebody from outside it', () => {
    expect(benchOf([], who('new'))[0].id).toBe('new');
  });
});

it('hangs a painting over every side of its panel', () => {
  for (const star of [...FAMOUS_STARS, who('nobody')]) {
    const art = panelArt(star.id, 200);
    expect(art.left).toBeLessThan(0);
    expect(art.top).toBeLessThan(0);
    expect(art.left + art.width).toBeGreaterThan(200);
  }
});
