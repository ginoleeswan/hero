import { circleData as data } from '../../../src/lib/landing/circleData';
import { circleOf } from '../../../src/lib/landing/circles';
import { crownOf } from '../../../src/lib/debate/stand';
import { CHEST, fits, NAMED, OVER, webLayout } from '../../../src/lib/landing/web';

jest.mock('../../../src/lib/supabase', () => ({ supabase: {} }));

const circles = [...data.people.keys()].map((id) => ({ id, ...circleOf(data, id)! }));

describe('who goes where round somebody', () => {
  it.each([280, 362, 420, 640, 800])('keeps every head on it and off the others at %i', (width) => {
    const kind = width >= 520 ? 'wide' : 'small';
    for (const { id, groups } of circles) {
      const { seats, head, unit, middle, height } = webLayout(width, groups);
      expect(middle.y - OVER * unit).toBeGreaterThanOrEqual(-0.5);
      expect(middle.y + CHEST * unit + NAMED[kind] * 0.8).toBeLessThanOrEqual(height + 0.5);
      for (const { x, y, looks } of seats) {
        expect(x - head * 0.9).toBeGreaterThanOrEqual(0);
        expect(x + head * 0.9).toBeLessThanOrEqual(width);
        expect(y - head).toBeGreaterThanOrEqual(0);
        expect(y + head).toBeLessThanOrEqual(height);
        // Everybody looks at whoever is in the middle, and nobody is in front of their face.
        expect(looks).toBe(x < middle.x ? 'right' : 'left');
        const apart = Math.abs(x - middle.x) - (head + unit) * 0.72;
        expect({ id, clear: apart >= 0 || Math.abs(y - middle.y) > unit }).toEqual({
          id,
          clear: true,
        });
      }
    }
  });

  it('puts them as far to one side as to the other', () => {
    for (const { groups } of circles) {
      const { seats, middle } = webLayout(640, groups);
      const far = (way: number) =>
        Math.max(0, ...seats.map((s) => (s.x - middle.x) * way).filter((v) => v > 0));
      if (far(1) && far(-1)) expect(Math.abs(far(1) - far(-1))).toBeLessThan(640 * 0.06);
    }
  });

  it('leaves room for a name between the two at the bottom', () => {
    for (const width of [280, 362, 640]) {
      expect(webLayout(width, circles[0].groups).between).toBeGreaterThan(width * 0.3);
    }
  });

  it('makes somebody smaller only for hair that is too tall for where they are', () => {
    expect(fits('nobody', 50, 'side')).toBe(50);
    for (const { id } of circles) {
      const size = fits(id, 50, 'side');
      expect(size).toBeLessThanOrEqual(50);
      expect(size * crownOf(id)).toBeLessThanOrEqual(50 * 1.5 + 0.01);
    }
  });
});
