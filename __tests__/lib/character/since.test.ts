import {
  CLEAR,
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
  it('goes by a few round years, and stops on the two that matter', () => {
    expect(yearsBetween(1938, 2026)).toEqual([1938, 1950, 1975, 2000, 2026]);
    expect(yearsBetween(1977, 2026)).toEqual([1977, 2000, 2026]);
    expect(yearsBetween(2024, 2026)).toEqual([2024, 2026]);
    for (let from = 1900; from < 2026; from++) {
      const years = yearsBetween(from, 2026);
      expect(years.length).toBeLessThanOrEqual(6);
      expect([years[0], years[years.length - 1]]).toEqual([from, 2026]);
      expect(years).toEqual([...new Set(years)].sort((a, b) => a - b));
    }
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

  it('starts on the first year and stops on the last, with nothing of the ones beside them', () => {
    expect(poseAt(rolls(5, 100), 0).y).toBe(0);
    expect(poseAt(rolls(5, 100), 1).y).toBeCloseTo(-4 * 100 * CLEAR);
    // Numbers are 0.7 as high as they are big, and the window is out of sight 0.5 either way.
    expect(CLEAR - 0.35).toBeGreaterThan(0.8);
  });

  it('goes by slowly enough to be read', () => {
    const at = sinceOf(phone);
    const [[from], [to]] = rolls(yearsBetween(1938, 2026).length, at.year.size);
    const gone = (yearsBetween(1938, 2026).length - 1) * at.year.size * CLEAR;
    // Across the screen, for each point of scrolling.
    expect(gone / ((to - from) * at.far)).toBeLessThan(1.2);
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
