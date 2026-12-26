import { EVENT_BRANDS, evenMark, lightOfEvent } from '../../src/constants/eventBrands';
import { COLORS } from '../../src/constants/colors';

const all = Object.values(EVENT_BRANDS);

describe('evenMark', () => {
  it('takes up the same area whatever shape the mark is', () => {
    for (const brand of all) {
      const { width, height } = evenMark(brand, 40000, 2000, 2000);
      expect((width * height) / (40000 * (brand.even ?? 1))).toBeCloseTo(1, 1);
      expect(width / height).toBeCloseTo(brand.aspect, 1);
    }
  });

  it('is never wider or taller than there is room for', () => {
    for (const brand of all) {
      const { width, height } = evenMark(brand, 90000, 300, 120);
      expect(width).toBeLessThanOrEqual(300);
      expect(height).toBeLessThanOrEqual(120);
    }
  });

  it('draws nothing where nothing has been measured yet, and never a negative size', () => {
    expect(evenMark(all[0], 0, 0, 0)).toEqual({ width: 0, height: 0 });
    expect(evenMark(all[0], -400, -20, -20)).toEqual({ width: 0, height: 0 });
  });
});

describe('lightOfEvent', () => {
  it('is its own colour before the one in the table', () => {
    expect(lightOfEvent('d23', '#1a9ba8')).toBe(EVENT_BRANDS.d23.light);
    expect(lightOfEvent('ccxp', '#63A936')).toBe('#63A936');
    expect(lightOfEvent('something-new', null)).toBe(COLORS.orange);
  });
});
