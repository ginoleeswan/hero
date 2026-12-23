import {
  comesIn,
  goesOver,
  OUT,
  rolls,
  sinceOf,
  yearsBetween,
} from '../../../src/lib/character/since';
import { poseAt } from '../../../src/lib/landing/scroll';

const phone = { years: [1938, 2026] as [number, number], width: 390, column: 350, screen: 844, wide: false }; // prettier-ignore

describe('from the first comic to this week', () => {
  it('goes by every ten years, and stops on the two that matter', () => {
    expect(yearsBetween(1938, 2026)).toEqual([1938, 1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020, 2026]); // prettier-ignore
    expect(yearsBetween(2024, 2026)).toEqual([2024, 2026]);
    expect(yearsBetween(1990, 2000)).toEqual([1990, 2000]);
  });

  it.each([
    ['a small phone', 320, 280, 568, false],
    ['a phone', 390, 350, 844, false],
    ['a tablet', 820, 740, 1180, false],
    ['a laptop', 1280, 1100, 720, true],
    ['a desktop', 1440, 1180, 900, true],
  ])('has room for all of it on %s', (_, width, column, screen, wide) => {
    const at = sinceOf({ years: [1938, 2026], width, column, screen, wide });
    const { first, row, year } = at;
    // The year is as wide as there is room for and no wider. 2026 is a good deal wider than 1938.
    expect(year.size * 2.26).toBeLessThanOrEqual(column + 1);
    // The cover is in front of the bottom of it, and not of all of it.
    expect(first.y).toBeGreaterThan(year.y + year.size * 0.5);
    expect(first.y).toBeLessThan(year.y + year.size * 1.02);
    expect(first.w).toBeLessThanOrEqual(column);
    expect(at.said).toBeGreaterThan(first.y + first.h);
    expect(row.y).toBeGreaterThanOrEqual(first.y);
    expect(at.height).toBeGreaterThan(row.y + row.h + OUT);
  });

  it('has one year at a time in the middle, and leaves the last one there', () => {
    const of = 11;
    const seen = (p: number) =>
      Array.from({ length: of }, (_, i) => poseAt(rolls(i, of, 100), p)).filter((k) => k.o > 0.5 && Math.abs(k.y) < 40).length; // prettier-ignore
    expect(poseAt(rolls(0, of, 100), 0)).toMatchObject({ y: 0, o: 1 });
    expect(poseAt(rolls(of - 1, of, 100), 1)).toMatchObject({ y: 0, o: 1 });
    for (let p = 0; p <= 1; p += 0.05) expect(seen(p)).toBeLessThanOrEqual(1);
    expect(seen(0)).toBe(1);
    expect(seen(1)).toBe(1);
  });

  it('puts the first one down exactly where the row starts', () => {
    const at = sinceOf(phone);
    const { x, y, s, r } = poseAt(goesOver(at, 20), 1);
    expect(at.first.w * s).toBeCloseTo(at.row.w, 0);
    expect(at.first.x + x - at.row.w / 2).toBeCloseTo(20, 0);
    expect(at.first.y + at.first.h / 2 + y - at.row.h / 2).toBeCloseTo(at.row.y, 0);
    expect(r).toBe(0);
  });

  it('has everybody else in by the end', () => {
    for (let i = 0; i < 6; i++)
      expect(poseAt(comesIn(i, 390), 1)).toMatchObject({ x: 0, y: 0, o: 1 });
  });
});
