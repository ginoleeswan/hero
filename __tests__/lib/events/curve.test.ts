import { daysOf, lineThrough, placed, under } from '../../../src/lib/events/curve';

const days = [10, 20, 100, 40].map((views, i) => ({ date: `2026-08-1${i}`, views }));

describe('how much an event was read about, as a line', () => {
  it('goes from one side to the other, with the busiest day at the top', () => {
    const at = placed(days, 300, 200, 50);
    expect(at.map(([x]) => x)).toEqual([0, 100, 200, 300]);
    expect(at[2][1]).toBe(50);
    expect(at[0][1]).toBe(185);
  });

  it('is never higher than the busiest day, or lower than the quietest', () => {
    const at = placed(days, 300, 200, 50);
    const ys = [...lineThrough(at).matchAll(/,(-?[\d.]+)/g)].map((m) => +m[1]);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(50);
    expect(Math.max(...ys)).toBeLessThanOrEqual(185);
  });

  it('is closed along the bottom when it is filled in', () => {
    expect(under(placed(days, 300, 200), 200)).toMatch(/L300,200L0,200Z$/);
    expect(under([], 200)).toBe('');
  });

  it('knows which of the days it was on', () => {
    expect(daysOf(days, '2026-08-11', '2026-08-12')).toEqual([1, 2]);
    expect(daysOf(days, '2026-08-12', null)).toEqual([2, 2]);
    expect(daysOf(days, '2026-09-01', '2026-09-02')).toBeNull();
    expect(daysOf(days, null, null)).toBeNull();
  });
});
