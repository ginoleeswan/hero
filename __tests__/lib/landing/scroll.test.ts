import {
  drawnOf,
  framesOf,
  passing,
  poseAt,
  uncovered,
  upTo,
  type Frame,
  type Key,
} from '../../../src/lib/landing/scroll';

describe('what is where at some point of the scroll', () => {
  const keys: Key[] = [
    [1, { x: 10, o: 0 }],
    [2, { x: 20, o: 1 }, 'linear'],
    [3, { y: 5 }],
  ];

  it('stays as it was before the first and after the last', () => {
    expect(poseAt(keys, 0)).toMatchObject({ x: 10, o: 0, s: 1 });
    expect(poseAt(keys, 9)).toMatchObject({ x: 20, y: 5, o: 1 });
  });

  it('keeps what a key does not mention', () => {
    expect(poseAt(keys, 3)).toMatchObject({ x: 20, y: 5, o: 1 });
  });

  it('gives the browser every key as a share of the whole of it', () => {
    const { move } = framesOf(keys, 4);
    expect(move[0].offset).toBe(0);
    expect(move[move.length - 1].offset).toBe(1);
    expect(move.map((f) => f.offset)).toEqual(expect.arrayContaining([0.25, 0.5, 0.75]));
  });

  it('is the same once it has been written down and read back', () => {
    // Whatever nobody gave comes back as null, which a browser refuses.
    const back = framesOf(JSON.parse(JSON.stringify(keys)) as Key[], 4);
    expect(back).toEqual(framesOf(keys, 4));
    for (const { easing } of back.move) expect(easing).not.toBeNull();
  });

  it('is not there to be tapped when it cannot be seen', () => {
    expect(framesOf(passing(1, 2), 4).seen).not.toBeNull();
    expect(framesOf([[0, { x: 1 }]], 4).seen).toBeNull();
  });
});

/** Where the browser has something, this far through the scroll. */
const place = (move: Frame[], p: number) => {
  const i = Math.max(0, move.findIndex((f, k) => f.offset <= p && (move[k + 1]?.offset ?? 2) > p)); // prettier-ignore
  const [a, b] = [move[i], move[i + 1] ?? move[i]];
  const t = b.offset > a.offset ? (p - a.offset) / (b.offset - a.offset) : 0;
  const curve = /cubic-bezier\(0.333333, (.+), 0.666667, (.+)\)/.exec(a.easing);
  const [y1, y2] = curve ? [Number(curve[1]), Number(curve[2])] : [1 / 3, 2 / 3];
  const done = 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t * t * y2 + t ** 3;
  const [from, to] = [a, b].map((f) => f.transform.match(/-?[\d.]+(?=px|deg|[,)])/g)!.map(Number));
  return from.map((v, k) => v + (to[k] - v) * done);
};
/** Its place and its speed at every step of the way. */
const run = (keys: Key[], screens = 1, steps = 400) => {
  const { move } = framesOf(keys, screens);
  const at = Array.from({ length: steps + 1 }, (_, i) => place(move, i / steps));
  return { at, speed: at.slice(1).map((v, i) => v.map((n, k) => (n - at[i][k]) * steps)) };
};

describe('how it gets from one place to the next', () => {
  // Down, on past somewhere and a different way after that, with a turn and a change of size.
  const keys: Key[] = [
    [0.1, { x: 0, y: 0, s: 1 }],
    [0.4, { x: 100, y: 40, s: 1.5 }],
    [0.6, { x: 300, y: 40, s: 1.2, r: 8 }],
    [0.9, { x: 320, y: -60, s: 1, r: 0 }],
  ];

  it('is where it was told to be at every point', () => {
    const { move } = framesOf(keys, 1);
    expect(place(move, 0.4).slice(0, 2)).toEqual([100, 40]);
    expect(place(move, 0.6).slice(0, 2)).toEqual([300, 40]);
    expect(place(move, 1).slice(0, 2)).toEqual([320, -60]);
  });

  it('never sets off, stops or changes speed all at once', () => {
    const { speed } = run(keys);
    for (const k of [0, 1]) {
      const fastest = Math.max(...speed.map((v) => Math.abs(v[k])));
      // To turn a corner is to lose half of that or more from one moment to the next.
      expect(Math.abs(speed[0][k])).toBeLessThan(fastest / 6);
      for (let i = 1; i < speed.length; i++)
        expect(Math.abs(speed[i][k] - speed[i - 1][k])).toBeLessThan(fastest / 6);
    }
  });

  it('never goes past where it is going and comes back', () => {
    const { at } = run(keys);
    for (let i = 1; i < at.length; i++) expect(at[i][0]).toBeGreaterThanOrEqual(at[i - 1][0] - 1e-6); // prettier-ignore
    expect(Math.max(...at.map((v) => v[1]))).toBeLessThanOrEqual(40.001);
  });

  it('goes at one speed where it is on its way before it starts', () => {
    const { speed } = run([[0, { y: 80 }, 'linear'], [1, { y: -80 }]]); // prettier-ignore
    for (const v of speed) expect(v[1]).toBeCloseTo(-160, 1);
  });

  it('is one curve where that will do, and not a lot of little lines', () => {
    expect(framesOf([[0.2, { y: 90, o: 0 }], [0.6, { y: 0, o: 1 }]], 1).move).toHaveLength(4); // prettier-ignore
  });

  it('says how big something is closely enough for the far end of it not to shake', () => {
    const { move } = framesOf([[0, { s: 0.4567891 }]], 1);
    expect(move[0].transform).toContain('scale(0.456789, 0.456789)');
  });
});

describe('uncovering a drawing', () => {
  it.each([
    ['up', false],
    ['down', false],
    ['down', true],
  ] as const)('leaves what is in the window exactly where it is, going %s', (way, steady) => {
    const { window, inside } = uncovered(way, 500, [0.2, 0.8], steady);
    const [a, b] = [run(window), run(inside)];
    a.at.forEach((v, i) => expect(v[1] + b.at[i][1]).toBeCloseTo(0, 6));
    expect(a.at[0][1]).toBe(way === 'down' ? -500 : 500);
    expect(a.at[a.at.length - 1][1]).toBeCloseTo(0, 6);
  });
});

it('draws a line from one end to the other, and leaves it there', () => {
  expect(drawnOf([1, 2], 4)).toEqual([
    { offset: 0, strokeDashoffset: 1 },
    { offset: 0.25, strokeDashoffset: 1 },
    { offset: 0.5, strokeDashoffset: 0 },
    { offset: 1, strokeDashoffset: 0 },
  ]);
});

it('can stop short of the end, exactly where it would have been by then', () => {
  const keys: Key[] = [
    [0, { x: 100, o: 0 }],
    [1, { x: 0, o: 1 }],
    [3, { x: 0, o: 0 }],
  ];
  const short = upTo(keys, 2);
  expect(Math.max(...short.map(([at]) => at))).toBe(2);
  for (const at of [0, 0.5, 1, 1.5, 2]) {
    const [a, b] = [poseAt(short, at), poseAt(keys, at)];
    expect(a.x).toBeCloseTo(b.x, 0);
    expect(a.o).toBeCloseTo(b.o, 1);
  }
});
