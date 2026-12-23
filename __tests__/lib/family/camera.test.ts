import { shotsOf } from '../../../src/lib/family/camera';
import { INTO } from '../../../src/lib/family/tree';
import { poseAt } from '../../../src/lib/landing/scroll';

const seat = (x: number, y: number, w: number, member: unknown = {}) => ({ x, y, w, member });
const tree = (height: number) =>
  ({ height, seats: [seat(175, height * 0.8, 120, null), seat(90, 60, 70), seat(260, 60, 70)] }) as unknown as Parameters<typeof shotsOf>[0]; // prettier-ignore
const phone = { width: 390, above: 240, screen: 844, clear: 200 };
type T = ReturnType<typeof tree>;
/** Where some of it is on the screen, while the page is not moving. */
const seen = (t: T, p: number, [x, y]: [number, number]) => {
  const { camera } = shotsOf(t, phone);
  const { s, x: dx, y: dy } = camera ? poseAt(camera, p) : { s: 1, x: 0, y: 0 };
  return [
    phone.width / 2 + s * (x - phone.width / 2) + dx,
    phone.above + t.height / 2 + s * (y - t.height / 2) + dy,
    s,
  ];
};
/** And where whoever it is about is, and how big. */
const mine = (t: T, p: number) => {
  const own = poseAt(shotsOf(t, phone).me, p);
  const [x, y, s] = seen(t, p, [t.seats[0].x + own.x, t.seats[0].y + own.y]);
  return [x, y, s * own.s];
};

describe('coming upon a family', () => {
  it.each([420, 900, 2400])('starts close up on whoever it is about, in a tree %d high', (h) => {
    const [x, y, s] = mine(tree(h), 0);
    expect(s).toBeGreaterThan(1.1);
    expect(x).toBeCloseTo(195, 0);
    expect(y).toBeGreaterThan(phone.clear);
    expect(y).toBeLessThan(phone.screen);
  });

  it.each([420, 900, 2400])('has nobody but them any bigger than they are, %d high', (h) => {
    const { camera } = shotsOf(tree(h), phone);
    for (const [, k] of camera ?? []) expect(k.s).toBeLessThanOrEqual(1);
  });

  it('has all of it in the picture once it has grown', () => {
    const t = tree(900);
    const [, top, s] = seen(t, 0.56, [195, -INTO]);
    const [, bottom] = seen(t, 0.56, [195, 900]);
    expect(s).toBeLessThan(1);
    expect(top).toBeGreaterThanOrEqual(phone.clear - 1);
    expect(bottom).toBeLessThanOrEqual(phone.screen);
  });

  it.each([420, 900, 2400])('ends as nothing but the page, in a tree %d high', (h) => {
    const t = tree(h);
    const { camera, me } = shotsOf(t, phone);
    for (const keys of [camera ?? [], me])
      expect(poseAt(keys, 1)).toMatchObject({ x: 0, y: 0, s: 1 });
  });

  it('never gets so far off that nobody knows who it is', () => {
    const { camera } = shotsOf(tree(9000), phone);
    expect(Math.min(...camera!.map(([, k]) => k.s ?? 1))).toBeGreaterThanOrEqual(0.42);
  });

  it.each([420, 900])('throws nobody about, in a tree %d high', (h) => {
    // Points across the screen for each one of scrolling, for whoever is on it.
    const t = tree(h);
    const { far, me } = shotsOf(t, phone);
    const gone = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (let p = 0.01; p <= 1; p += 0.01) {
      expect(gone(mine(t, p), mine(t, p - 0.01)) / (far / 100)).toBeLessThan(1.6);
      for (const s of t.seats.slice(1))
        expect(gone(seen(t, p, [s.x, s.y]), seen(t, p - 0.01, [s.x, s.y])) / (far / 100)).toBeLessThan(1.6); // prettier-ignore
    }
    expect(me[1][0]).toBeLessThan(0.7);
  });

  it.each([420, 900, 2400])('has the nearest there first, in a tree %d high', (h) => {
    const t = tree(h);
    const { arrives, grows, camera } = shotsOf(t, phone);
    const beside = { x: 300, y: t.seats[0].y };
    const [near, far] = [arrives(beside), arrives(t.seats[1])];
    expect(near[0]).toBeGreaterThanOrEqual(grows[0]);
    expect(far[0]).toBeGreaterThan(near[0]);
    // Everybody is there before it goes in to any of them.
    expect(far[1]).toBeLessThanOrEqual(camera ? camera[0][0] + 0.05 : 1);
  });
});
