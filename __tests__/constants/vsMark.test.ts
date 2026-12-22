import { VS_H, VS_LEAN, VS_LINE, VS_W, vsMarkDataUri, vsPaths } from '../../src/constants/vsMark';

/** Every point a path goes through or bends towards. */
const points = (d: string) =>
  [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => [Number(x), Number(y)] as const);

describe.each([VS_LEAN, 0.15, 0.1, 0.05])('the VS, cut by a line that leans %s', (lean) => {
  const { v, s, line } = vsPaths(lean);
  /** How far to the right of the line a point is. */
  const past = ([x, y]: readonly [number, number]) => x - VS_W / 2 + (y - VS_H / 2) * lean;

  it('keeps each letter on its own side, clear of the line', () => {
    for (const p of points(v)) expect(past(p)).toBeLessThan(-VS_LINE);
    for (const p of points(s)) expect(past(p)).toBeGreaterThan(VS_LINE);
  });

  it('is all in the box, so that nothing is cut off at the edge of it', () => {
    for (const [x, y] of [...points(v), ...points(s)]) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(VS_W);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(VS_H);
    }
  });

  it('is balanced: each letter goes as far out as the other, and one is up and one is down', () => {
    const [vx, sx] = [v, s].map((d) => points(d).map(([x]) => x));
    expect(Math.abs(Math.min(...vx) - (VS_W - Math.max(...sx)))).toBeLessThan(VS_W * 0.05);
    const [vy, sy] = [v, s].map((d) => points(d).map(([, y]) => y));
    expect(Math.min(...vy)).toBeLessThan(Math.min(...sy));
    expect(Math.max(...vy)).toBeLessThan(Math.max(...sy));
  });

  it('has a line from the top of the box to the bottom', () => {
    const ys = points(line).map(([, y]) => y);
    expect([Math.min(...ys), Math.max(...ys)]).toEqual([0, VS_H]);
  });
});

it('is a picture in the colours it is asked for', () => {
  const svg = decodeURIComponent(vsMarkDataUri('#abcdef', '#123456').split(',')[1]);
  expect(svg.match(/#abcdef/g)).toHaveLength(2);
  expect(svg.match(/#123456/g)).toHaveLength(1);
});
