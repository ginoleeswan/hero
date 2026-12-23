import { shotsOf } from '../../../src/lib/family/camera';
import { INTO } from '../../../src/lib/family/tree';
import { poseAt } from '../../../src/lib/landing/scroll';

const seat = (x: number, y: number, w: number, member: unknown = {}) => ({ x, y, w, member });
const tree = (height: number) =>
  ({ height, seats: [seat(175, height * 0.8, 120, null), seat(90, 60, 70), seat(260, 60, 70)] }) as unknown as Parameters<typeof shotsOf>[0]; // prettier-ignore
const phone = { width: 390, above: 240, screen: 844, clear: 200 };
/** Where some of it is on the screen, while the page is not moving. */
const seen = (t: ReturnType<typeof tree>, p: number, [x, y]: [number, number]) => {
  const { s, x: dx, y: dy } = poseAt(shotsOf(t, phone).camera, p);
  return [
    phone.width / 2 + s * (x - phone.width / 2) + dx,
    phone.above + t.height / 2 + s * (y - t.height / 2) + dy,
    s,
  ];
};

describe('coming upon a family', () => {
  it.each([420, 900, 2400])('starts close up on whoever it is about, in a tree %d high', (h) => {
    const t = tree(h);
    const me = t.seats[0];
    const [x, y, s] = seen(t, 0, [me.x, me.y]);
    expect(s).toBeGreaterThan(1.1);
    expect(x).toBeCloseTo(195, 0);
    expect(y).toBeGreaterThan(phone.clear);
    expect(y).toBeLessThan(phone.screen);
  });

  it('has all of it in the picture once it has drawn back', () => {
    const t = tree(900);
    const [, top, s] = seen(t, 0.6, [195, -INTO]);
    const [, bottom] = seen(t, 0.6, [195, 900]);
    expect(s).toBeLessThan(1);
    expect(top).toBeGreaterThanOrEqual(phone.clear - 1);
    expect(bottom).toBeLessThanOrEqual(phone.screen);
  });

  it.each([420, 900, 2400])('ends as nothing but the page, in a tree %d high', (h) => {
    expect(poseAt(shotsOf(tree(h), phone).camera, 1)).toMatchObject({ x: 0, y: 0, s: 1 });
  });

  it('never gets so far off that nobody knows who it is', () => {
    const { camera } = shotsOf(tree(9000), phone);
    expect(Math.min(...camera.map(([, k]) => k.s ?? 1))).toBeGreaterThanOrEqual(0.42);
  });

  it('has the nearest there first, and everybody before it has finished', () => {
    const t = tree(900);
    const { arrives, grows } = shotsOf(t, phone);
    const [me, one] = t.seats;
    expect(arrives(me)).toBe(grows[0]);
    expect(arrives(one)).toBeGreaterThan(arrives(me));
    for (const s of t.seats) expect(arrives(s)).toBeLessThan(grows[1]);
  });
});
