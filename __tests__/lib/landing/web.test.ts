import { circleData as data } from '../../../src/lib/landing/circleData';
import { circleOf } from '../../../src/lib/landing/circles';
import { crownOf, whole } from '../../../src/lib/debate/stand';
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

  it('lets nobody up out of the window who was painted cut off, and clears everybody else', () => {
    let up = 0;
    for (const width of [280, 362, 640]) {
      for (const { id, groups } of circles) {
        const { seats, sill, rises, head, unit, middle } = webLayout(width, groups, id);
        const top = seats.filter((s) => s.row === 0);
        const middleTop = middle.y - fits(id, unit, 'middle') * crownOf(id);
        if (rises) {
          up += 1;
          expect({ id, all: top.every((s) => whole(s.tie.who.id)) }).toEqual({ id, all: true });
          // One on each side, or it is lopsided.
          expect(top).toHaveLength(2);
          expect(whole(id) || middleTop > sill).toBe(true);
        } else {
          for (const { tie, y } of top) {
            const crown = fits(tie.who.id, head, 'side') * crownOf(tie.who.id);
            expect(y - crown).toBeGreaterThan(sill);
          }
          expect(middleTop).toBeGreaterThan(sill);
        }
        // Everybody under them is all the way in it.
        for (const { y, row } of seats) if (row > 0) expect(y - head).toBeGreaterThan(sill);
      }
    }
    expect(up).toBeGreaterThan(300);
  });

  it('shows the same people as they were given, whoever of them is at the top', () => {
    for (const { groups } of circles) {
      if (groups.length < 2) continue;
      const given = groups.flatMap((g) => g.ties.slice(0, 3).map((t) => t.who.id));
      expect(new Set(webLayout(362, groups).seats.map((s) => s.tie.who.id))).toEqual(
        new Set(given),
      );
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
