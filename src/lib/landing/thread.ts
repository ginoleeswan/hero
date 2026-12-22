// Who he is connected to, and who they are connected to: a light that runs from one of them to
// the next, the camera going with it, until it is back where it started. Then it pulls back, and
// everybody is on it. Where each of them is, in heads of his from the middle of his, and what
// the camera is on at every point of the scroll.
import { stand, type Standing } from '../debate/stand';
import type { Box } from '../game/packetLayout';
import type { Key, Pose } from './scroll';

export interface Point {
  x: number;
  y: number;
}
/** What the camera is doing: how far everything has been moved, and how big it is. */
type Shot = Point & { k: number };

type Place = [id: string, name: string, word: string, hue: string, x: number, y: number, size: number, looks: 'left' | 'right']; // prettier-ignore
/** The colour of the light he is in. */
const HIS = '#e8401f';
/** The ones it goes to, in turn. What each of them did is to whoever was before. */
const CHAIN: [id: string, name: string, did: string][] = [
  ['cv-2206', 'Obi-Wan Kenobi', 'Trained Vader.'],
  ['207', 'Darth Maul', 'Killed Obi-Wan’s master.'],
  ['cv-55028', 'Ahsoka Tano', 'Captured Maul.'],
  ['208', 'Darth Vader', 'Trained Ahsoka.'],
];
const PLACES: Record<'tall' | 'wide', Place[]> = {
  tall: [
    ['cv-2206', 'Obi-Wan', 'Old master', '#3d9be0', -1.95, 1.75, 0.86, 'right'],
    ['207', 'Maul', 'Rival', '#d3202b', 0, 3.85, 0.86, 'left'],
    ['cv-55028', 'Ahsoka', 'Old student', '#e8762c', 1.95, 1.75, 0.9, 'left'],
    ['418', 'Luke', 'Son', '#4fb6b0', -1.95, -1.7, 0.84, 'right'],
    ['127', 'Boba Fett', 'Hired him', '#7fae3a', 1.95, -1.7, 0.84, 'left'],
  ],
  wide: [
    ['cv-2206', 'Obi-Wan', 'Old master', '#3d9be0', -3, 0.4, 0.86, 'right'],
    ['207', 'Maul', 'Rival', '#d3202b', 0.1, 2.6, 0.86, 'left'],
    ['cv-55028', 'Ahsoka', 'Old student', '#e8762c', 3, 0.4, 0.9, 'left'],
    ['418', 'Luke', 'Son', '#4fb6b0', -5.7, -0.5, 0.86, 'right'],
    ['127', 'Boba Fett', 'Hired him', '#7fae3a', 5.7, -0.5, 0.86, 'left'],
    ['cv-6335', 'C-3PO', 'Built him', '#e0a52c', -3.9, 2.7, 0.8, 'right'],
    ['h_3420c0c3-78e7-4c78-a8db-3d28d48151f2', 'Tarkin', 'Commander', '#6d7fd6', 3.9, 2.7, 0.84, 'left'], // prettier-ignore
  ],
};
/** Who else knows each other, besides him, for when all of it is there. */
const ALSO: [string, string][] = [
  ['cv-2206', '418'],
  ['127', 'cv-55028'],
  ['cv-2206', 'cv-6335'],
  ['h_3420c0c3-78e7-4c78-a8db-3d28d48151f2', 'cv-55028'],
];

/** From the nose back to the middle of a head, and what of a head there is round that. */
const BACK = 0.75;
const ROUND = { side: 1.02, up: 1.2, down: 1.08 };
/** His goes out further than that at the back. */
const HELMET = 1.3;

/** In screens: from one of them to the next, and how much of that is on the way. */
export const LINK = 0.38;
const GOING = 0.25;
export const LEAD = 0.12;
const PULL = 0.3;
/** What is not being talked about. */
const DIM = 0.16;

export interface Knot {
  id: string;
  name: string;
  word: string;
  hue: string;
  size: number;
  /** The middle of their head, from the middle of his. */
  at: Point;
  /** Their cut-out, from there too. */
  spot: Standing;
  keys: Key[];
}
export interface Thread {
  key: string;
  d: string;
  from: Point;
  to: Point;
  hues: [string, string];
  /** When it is drawn, or null for one that comes up with all the rest. */
  drawn: [number, number] | null;
  /** The light at the end of it, on its way. */
  spark: Key[];
}
export interface Web {
  /** The middle of his head on the screen, before anything has moved. Everything is from here. */
  heart: Point;
  /** One head of his. */
  unit: number;
  his: { hue: string; spot: Standing; keys: Key[] };
  /** All of it goes at once, and before what is next has come. */
  going: Key[];
  knots: Knot[];
  threads: Thread[];
  /** The part of it that has threads on it. */
  box: Box;
  camera: Key[];
  /** The same, for him: he is on the stage before this and after it. */
  star: Key[];
  said: { name: string; did: string; from: number; to: number }[];
  /** Everybody's name comes up, once there is room for them. */
  named: Key[];
  /** Where it says who it is. */
  caption: { y: number; size: number };
  /** While the camera is close, so that nothing goes by behind the words. */
  dark: { over: Key[]; under: Key[] };
}

/** A bend, so that it hangs between them like something with a weight. */
const bend = (a: Point, b: Point, by: number): Point => ({
  x: (a.x + b.x) / 2 - (b.y - a.y) * by,
  y: (a.y + b.y) / 2 + (b.x - a.x) * by,
});
const along = (a: Point, m: Point, b: Point, t: number): Point => ({
  x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * m.x + t ** 2 * b.x,
  y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * m.y + t ** 2 * b.y,
});

export function webOf({
  wide,
  star,
  nose,
  size: unit,
  room,
  ends,
  span: [from, to],
  before,
  after,
}: {
  wide: boolean;
  /** Him, as he is laid out, and where his nose and eyes are. */
  star: Standing;
  nose: Point;
  size: number;
  /** What there is for all of it, from under the words to the button. */
  room: Box;
  /** How much of the bottom of that goes to who it is. */
  ends: number;
  span: readonly [number, number];
  /** How he is just before this, and just after. */
  before: Pick<Pose, 'x' | 'y' | 's'>;
  after: Pick<Pose, 'x' | 'y' | 's'>;
}): Web {
  const heart = { x: nose.x + unit * BACK, y: nose.y };
  const px = (x: number, y: number): Point => ({ x: x * unit, y: y * unit });
  const places = PLACES[wide ? 'wide' : 'tall'];

  // Everything turns about his head, and he is a picture that turns about its own middle.
  const off = { x: heart.x - star.x - star.w / 2, y: heart.y - star.y - star.h / 2 };
  const him = ({ x, y, k }: Shot): Pick<Pose, 'x' | 'y' | 's'> => ({
    x: x + (1 - k) * off.x,
    y: y + (1 - k) * off.y,
    s: k,
  });
  const shotOf = ({ x, y, s }: Pick<Pose, 'x' | 'y' | 's'>): Shot => ({
    x: x - (1 - s) * off.x,
    y: y - (1 - s) * off.y,
    k: s,
  });

  const he = { id: CHAIN[3][0], at: { x: 0, y: 0 }, size: 1, hue: HIS };

  /** As close as it can be with all of these people in it, and them in the middle. */
  const on = (
    who: { id: string; at: Point; size: number }[],
    frame: Box,
    most: number,
    spill: number,
  ) => {
    const side = (way: -1 | 1) =>
      who.map(
        (w) => w.at.x + way * (w.id === he.id && way > 0 ? HELMET : ROUND.side) * w.size * unit,
      );
    const [left, right] = [Math.min(...side(-1)), Math.max(...side(1))];
    const high = Math.min(...who.map((w) => w.at.y - ROUND.up * w.size * unit));
    const low = Math.max(...who.map((w) => w.at.y + ROUND.down * w.size * unit));
    const k = Math.min(most, (frame.w * spill) / (right - left), frame.h / (low - high));
    return {
      x: frame.x + frame.w / 2 - heart.x - (k * (left + right)) / 2,
      y: frame.y + frame.h / 2 - heart.y - (k * (high + low)) / 2,
      k,
    };
  };

  const people = places.map(([id, name, word, hue, x, y, size]) => ({ id, name, word, hue, size, at: px(x, y) })); // prettier-ignore
  const who = (id: string) => people.find((p) => p.id === id) ?? he;
  const links = CHAIN.map(([id], i) => ({ a: i === 0 ? he : who(CHAIN[i - 1][0]), b: who(id) }));

  const close = { ...room, h: room.h - ends };
  const shots = links.map(({ a, b }) => on([a, b], close, wide ? 1.1 : 1, wide ? 0.8 : 1.03));
  const all = on([he, ...people], { ...room, h: room.h - (wide ? 34 : 38) }, 1, wide ? 0.97 : 1.02);
  /** Never quite still: a little closer for as long as it is on somebody. */
  const nearer = (shot: Shot, by: number): Shot => {
    const [cx, cy] = [room.x + room.w / 2 - heart.x, room.y + room.h / 2 - heart.y];
    return { x: cx + (shot.x - cx) * by, y: cy + (shot.y - cy) * by, k: shot.k * by };
  };

  const begin = (i: number) => from + LEAD + i * LINK;
  const far = begin(CHAIN.length);
  const leave = to - 0.2;
  const track: [at: number, shot: Shot, ease?: string][] = [
    [from - 0.04, shotOf(before)],
    ...shots.flatMap((shot, i): [number, Shot, string?][] => [
      [begin(i) + GOING, shot, 'linear'],
      [begin(i + 1), nearer(shot, 1.03)],
    ]),
    [far + PULL, all, 'linear'],
    [leave, nearer(all, 1.02)],
    [to + 0.3, shotOf(after), 'linear'],
  ];
  /** He is in the first and the last of them, and when it has pulled back. */
  const faint = new Set([1, 2].map((i) => begin(i) + GOING).concat(begin(2), begin(3)));
  const camera = track.map(([at, { x, y, k }, ease]): Key => [at, { x, y, s: k }, ease]);
  const starKeys = track.map(([at, shot, ease]): Key => [
    at,
    { ...him(shot), o: faint.has(at) ? DIM : 1 },
    ease,
  ]);

  const knots = places.flatMap(([id, name, word, hue, x, y, size, looks]): Knot[] => {
    const at = px(x, y);
    const tall = size * unit;
    const spot = stand(id, {
      x: at.x + (looks === 'left' ? -1 : 1) * BACK * tall,
      y: at.y,
      size: tall,
      looks,
    });
    if (!spot) return [];
    const i = CHAIN.findIndex(([who]) => who === id);
    const extra = places.filter(([who]) => !CHAIN.some(([c]) => c === who)).findIndex(([who]) => who === id); // prettier-ignore
    const lit = i < 0 ? far + 0.1 + extra * 0.035 : begin(i) + GOING - 0.1;
    // With room for them at the side of it, whoever is next along is there already, in the dark.
    const seen = wide && i < 0 ? begin(x < 0 ? 1 : 2) + 0.06 : null;
    const keys: Key[] = [
      ...(seen === null
        ? ([[lit, { o: 0, s: 0.9 }]] as Key[])
        : ([
            [seen, { o: 0, s: 0.96 }],
            [seen + 0.18, { o: DIM }],
            [lit, { o: DIM, s: 1 }],
          ] as Key[])),
      [lit + 0.13, { o: 1, s: 1 }],
      // Theirs, and the one after, where they are who it is about. Then it is about somebody else.
      ...(i < 0 || i === 2
        ? []
        : ([
            [begin(i + 2), { o: 1 }],
            [begin(i + 2) + 0.14, { o: DIM }],
            [far + 0.04, { o: DIM }],
            [far + 0.2, { o: 1 }],
          ] as Key[])),
    ];
    return [{ id, name, word, hue, size: tall, at, spot, keys }];
  });

  const chained = links.map(({ a, b }, i) => {
    const [start, end] = [begin(i) + 0.02, begin(i) + GOING];
    return thread(a, b, i === 3 ? -0.16 : 0.16, [start, end]);
  });
  const rest = [
    ...people.filter((p) => !CHAIN.some(([id]) => id === p.id)).map((p) => [he, p] as const),
    ...ALSO.map(([a, b]) => [who(a), who(b)] as const),
  ].filter(([a, b]) => a !== b && b !== he);
  const threads = [...chained, ...rest.map(([a, b]) => thread(a, b, 0.1, null))];
  const edge = unit * 0.6;
  const [xs, ys] = [people.map((p) => p.at.x), people.map((p) => p.at.y)];
  const [x0, y0] = [Math.min(0, ...xs) - edge, Math.min(0, ...ys) - edge];
  return {
    heart,
    unit,
    his: {
      hue: HIS,
      spot: { ...star, x: star.x - heart.x, y: star.y - heart.y },
      keys: [
        [begin(1), { o: 1 }],
        [begin(1) + GOING, { o: DIM }],
        [begin(3), { o: DIM }],
        [begin(3) + GOING, { o: 1 }],
      ],
    },
    going: [
      [from - 0.02, { o: 0 }],
      [from + 0.1, { o: 1 }],
      [leave + 0.02, { o: 1 }],
      [leave + 0.2, { o: 0 }],
    ],
    knots,
    threads,
    box: { x: x0, y: y0, w: Math.max(0, ...xs) + edge - x0, h: Math.max(0, ...ys) + edge - y0 },
    camera,
    star: starKeys,
    said: CHAIN.map(([, name, did], i) => ({
      name,
      did,
      from: begin(i) + GOING - 0.09,
      to: begin(i + 1) + 0.05,
    })),
    named: [
      [far + PULL - 0.12, { o: 0 }],
      [far + PULL + 0.04, { o: 1 }],
    ],
    dark: {
      over: [
        [from + 0.1, { o: 0 }],
        [begin(0) + GOING, { o: 1 }],
        [leave, { o: 1 }],
        [to, { o: 0 }],
      ],
      under: [
        [begin(0) + 0.1, { o: 0 }],
        [begin(0) + GOING, { o: 1 }],
        [far, { o: 1 }],
        [far + 0.16, { o: 0 }],
      ],
    },
    caption: { y: room.y + room.h - ends + (wide ? 14 : 10), size: wide ? 46 : 32 },
  };
}

function thread(
  a: { id: string; at: Point; hue: string },
  b: { id: string; at: Point; hue: string },
  by: number,
  drawn: [number, number] | null,
): Thread {
  const [p, q] = [a.at, b.at];
  const m = bend(p, q, by);
  const f = (v: number) => v.toFixed(1);
  const steps = 8;
  const spark = drawn
    ? Array.from({ length: steps + 1 }, (_, i): Key => {
        const { x, y } = along(p, m, q, i / steps);
        const at = drawn[0] + ((drawn[1] - drawn[0]) * lengthTo(p, m, q, i / steps)) / lengthTo(p, m, q, 1); // prettier-ignore
        return [at, { x, y, o: i === 0 || i === steps ? 0 : 1 }, 'linear'];
      })
    : [];
  return {
    key: `${a.id}>${b.id}`,
    d: `M${f(p.x)} ${f(p.y)}Q${f(m.x)} ${f(m.y)} ${f(q.x)} ${f(q.y)}`,
    from: p,
    to: q,
    hues: [a.hue, b.hue],
    drawn,
    spark,
  };
}

/** How long it is as far as this. The line is drawn by length, and the light is at the end of it. */
function lengthTo(a: Point, m: Point, b: Point, t: number): number {
  let sum = 0;
  let was = a;
  const n = Math.max(1, Math.round(t * 32));
  for (let i = 1; i <= n; i++) {
    const now = along(a, m, b, (t * i) / n);
    sum += Math.hypot(now.x - was.x, now.y - was.y);
    was = now;
  }
  return t === 0 ? 0 : sum;
}
