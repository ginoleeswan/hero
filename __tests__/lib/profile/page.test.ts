import {
  captionSize,
  galleryRows,
  mainUniverse,
  nextBadge,
  tasteLine,
  tasteParts,
} from '../../../src/lib/profile/page';
import type { Badge } from '../../../src/lib/profile/badges';

const same = (n: string) => n;
const facet = (name: string, weight: number) => ({ name, weight });

describe('galleryRows', () => {
  it.each([true, false])('has a card for everybody and no holes (wide: %s)', (wide) => {
    for (let n = 1; n <= 40; n += 1) {
      const rows = galleryRows(n, wide);
      expect(rows.reduce((sum, r) => sum + r.length, 0)).toBe(n);
    }
  });
  it('never repeats a row straight away while there are enough to fill it', () => {
    const rows = galleryRows(14, false);
    rows.slice(1, -1).forEach((r, i) => expect(r).not.toEqual(rows[i]));
  });
  it('is nothing for nobody', () => expect(galleryRows(0, true)).toEqual([]));
});

describe('nextBadge', () => {
  const badge = (id: string, current: number, target: number, earned = false) =>
    ({ id, label: id, earned, progress: { current, target } }) as unknown as Badge;
  it('is the one with the least left to do', () => {
    // A hundredth of the way through a long wait is not nearly there.
    expect(nextBadge([badge('veteran', 2, 180), badge('streak', 0, 3)])?.id).toBe('streak');
  });
  it('skips earned ones and ones with no way to tell', () => {
    const supporter = { id: 'supporter', earned: false } as unknown as Badge;
    expect(nextBadge([supporter, badge('done', 10, 10, true)])).toBeNull();
  });
});

describe('taste', () => {
  it('names a universe only when it has more than half', () => {
    expect(mainUniverse([facet('Marvel', 5), facet('DC', 5)], same)).toBeNull();
    expect(mainUniverse([facet('Marvel', 6), facet('DC', 5)], same)).toBe('Marvel');
    expect(mainUniverse([], same)).toBeNull();
  });
  it('says only what it knows', () => {
    expect(tasteLine('Heroes', 'DC')).toBe('Mostly heroes, and mostly from DC.');
    expect(tasteLine('Villains', null)).toBe('Mostly villains.');
    expect(tasteLine(null, 'DC')).toBe('Mostly from DC.');
    expect(tasteLine(null, null)).toBe('');
  });
  it('puts the small ones together and still adds up', () => {
    const parts = tasteParts(
      ['a', 'b', 'c', 'd', 'e'].map((n, i) => facet(n, 50 - i * 10)),
      same,
    );
    expect(parts.map((p) => p.name)).toEqual(['a', 'b', 'c', 'Other']);
    expect(parts.reduce((sum, p) => sum + p.pct, 0)).toBe(100);
    expect(tasteParts([], same)).toEqual([]);
  });
});

it('makes a long name smaller, and never larger or unreadable', () => {
  expect(captionSize('Hulk', 200)).toBe(18);
  expect(captionSize('Wonder Woman', 110)).toBeLessThan(18);
  expect(captionSize('The Incredible Something of Somewhere', 90)).toBe(12);
});
