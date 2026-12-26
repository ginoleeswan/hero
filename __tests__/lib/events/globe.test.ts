import { apart, between, fine, lookingAt, nearSide, under } from '../../../src/lib/events/globe';
import { LAND } from '../../../src/lib/events/land';

const TOKYO = { lat: 35.63, lon: 139.79 };
const LA = { lat: 34.04, lon: -118.27 };

describe('the globe', () => {
  it('has what it is looking at in the middle, and the other side of the world behind it', () => {
    const at = lookingAt(TOKYO);
    const [x, y, near] = at(TOKYO.lon, TOKYO.lat);
    expect([x, y].map((v) => Math.abs(v) < 1e-9)).toEqual([true, true]);
    expect(near).toBeCloseTo(1);
    expect(at(TOKYO.lon - 180, -TOKYO.lat)[2]).toBeCloseTo(-1);
  });

  it('puts a place as far up as it was asked to', () => {
    const [x, y] = lookingAt(under(TOKYO, 0.7))(TOKYO.lon, TOKYO.lat);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(-0.7);
  });

  it('turns the short way round, over the date line', () => {
    expect(apart(TOKYO, LA)).toBeLessThan(110);
    const half = between(TOKYO, LA, 0.5);
    expect(Math.abs(half.lon)).toBeGreaterThan(160);
    expect(between(TOKYO, LA, 1).lon).toBeCloseTo(LA.lon);
  });

  it('draws nothing past the edge of itself', () => {
    const at = lookingAt(under(TOKYO, 0.7));
    const seen = LAND.map((ring) => nearSide(fine(ring), at)).filter((s) => s !== null);
    expect(seen.length).toBeGreaterThan(8);
    for (const [x, y] of seen.flat()) expect(Math.hypot(x, y)).toBeLessThanOrEqual(1.0001);
  });

  it('is made of real places', () => {
    for (const [lon, lat] of LAND.flat()) {
      expect(Math.abs(lon) <= 180 && Math.abs(lat) <= 90).toBe(true);
    }
  });
});
