// The drawing of a family tree: a trunk, boughs that sweep out of it and get thinner all the way
// to whoever hangs from them, and leaves wherever there is room for one. Who is joined to whom
// is lib/family/tree. This only makes something of the lines it gives.
import { OVER, type Seat, type Strand } from './tree';

export interface Limb {
  key: string;
  kind: Strand['kind'];
  d: string;
  /** The side of it the light is not on. */
  shade: string;
  /** Whoever hangs from it. */
  to: Seat | null;
}
export interface Leaf {
  x: number;
  y: number;
  /** Which way it points, in degrees. */
  turn: number;
  size: number;
  /** Which of the colours it is, from the commonest. */
  hue: number;
}
/** What somebody who was taken in is tied on with. */
export interface Tie {
  x: number;
  y: number;
  turn: number;
  w: number;
}
export interface Vine {
  limbs: Limb[];
  leaves: Leaf[];
  ties: Tie[];
}

type Point = readonly [x: number, y: number];
const STEP = 5;
const f = (n: number) => Math.round(n * 10) / 10;
const far = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The same leaves on the same family every time. */
const chance = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/**
 * Through all of these, sweeping round the corners, with a point every few pixels. There is a
 * lot more room to turn in along a row than there is between one row and the next.
 */
export function along(path: Point[], bend: number): Point[] {
  const at = path.filter((p, i) => i === 0 || far(p, path[i - 1]) > 1);
  const rough: Point[] = [at[0]];
  for (let i = 1; i < at.length; i++) {
    const [a, b, c] = [at[i - 1], at[i], at[i + 1]];
    if (!c) {
      rough.push(b);
      break;
    }
    const near = (p: Point, all: boolean): Point => {
      const long = far(p, b);
      const flat = Math.abs(p[0] - b[0]) > Math.abs(p[1] - b[1]);
      const r = Math.min(flat ? bend * 2.6 : bend, all ? long : long / 2) / long;
      return [b[0] + (p[0] - b[0]) * r, b[1] + (p[1] - b[1]) * r];
    };
    const [from, to] = [near(a, i === 1), near(c, i === at.length - 2)];
    for (let k = 0; k <= 14; k++) {
      const t = k / 14;
      // Held closer to the corner than a quarter of a circle is, so that it springs.
      const [u, v, w, z] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      const h = 0.68;
      const [p, q] = [from, to].map((e): Point => [e[0] + (b[0] - e[0]) * h, e[1] + (b[1] - e[1]) * h]); // prettier-ignore
      rough.push([u * from[0] + v * p[0] + w * q[0] + z * to[0], u * from[1] + v * p[1] + w * q[1] + z * to[1]]); // prettier-ignore
    }
  }
  const out: Point[] = [rough[0]];
  let left = STEP;
  for (let i = 1; i < rough.length; i++) {
    let a = rough[i - 1];
    const b = rough[i];
    let long = far(a, b);
    while (long >= left && long > 0) {
      a = [a[0] + ((b[0] - a[0]) * left) / long, a[1] + ((b[1] - a[1]) * left) / long];
      out.push(a);
      long -= left;
      left = STEP;
    }
    left -= long;
  }
  return out;
}

/** Nothing that grew is straight. */
const grown = (line: Point[], much: number): Point[] =>
  line.map(([x, y], i) => {
    const held = Math.min(1, (i * STEP) / 30, ((line.length - 1 - i) * STEP) / 30) * much;
    return [x + Math.sin(y / 34 + 1) * held, y + Math.sin(x / 41) * held];
  });

const facing = (line: Point[], i: number) => {
  const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
};

/** All the way round it, and round the side of it that is in the shade. */
function outline(line: Point[], wide: (i: number) => number): { d: string; shade: string } {
  const [up, down, dark, core]: string[][] = [[], [], [], []];
  line.forEach(([x, y], i) => {
    // It comes to a round end wherever it goes behind something.
    const end = Math.min(1, (Math.min(i, line.length - 1 - i) * STEP + 1.2) / 5);
    const half = (wide(i) / 2) * Math.sqrt(1 - (1 - end) ** 2);
    const a = facing(line, i) + Math.PI / 2;
    const [nx, ny] = [Math.cos(a), Math.sin(a)];
    up.push(`${f(x + nx * half)} ${f(y + ny * half)}`);
    down.push(`${f(x - nx * half)} ${f(y - ny * half)}`);
    // The light comes from over their right shoulder, as it does on their faces.
    const lit = nx * 0.86 + ny * 0.5;
    const side = Math.sign(lit) || 1;
    dark.push(`${f(x + nx * half * side)} ${f(y + ny * half * side)}`);
    const in_ = half * side * (1 - Math.min(1, Math.abs(lit) * 1.15));
    core.push(`${f(x + nx * in_)} ${f(y + ny * in_)}`);
  });
  return {
    d: `M${up.join('L')}L${down.reverse().join('L')}Z`,
    shade: `M${dark.join('L')}L${core.reverse().join('L')}Z`,
  };
}

const THICK: Record<Strand['kind'], [from: number, to: number]> = {
  stem: [11, 5],
  born: [7, 2.4],
  chosen: [7, 2.4],
  side: [2.6, 1.5],
  wed: [1.8, 1.8],
};
/** What is in front of what: whoever is not on the line is behind it. */
const ORDER: Strand['kind'][] = ['side', 'wed', 'chosen', 'born', 'stem'];

export function vineOf(
  { strands, seats }: { strands: Strand[]; seats: Seat[] },
  {
    width,
    bend,
    leaf,
    thick = 1,
    wordsOf,
  }: {
    width: number;
    bend: number;
    /** How long one is, more or less. None at all for nought. */
    leaf: number;
    /** From far off they are drawn thicker, or there would be nothing to see. */
    thick?: number;
    /** How wide and how high what is written under somebody is. */
    wordsOf: (seat: Seat) => [w: number, h: number];
  },
): Vine {
  const next = chance(seats.length * 7919 + strands.length);
  const them = seats.map((s) => {
    const [w, h] = wordsOf(s);
    return { ...s, half: w / 2, foot: s.y + s.w / 2 + h };
  });
  /** Behind a face, or behind what somebody is called. Their own name is on a plate over it. */
  const behind = ([x, y]: Point) =>
    them.some(
      (s) =>
        ((x - s.x) / (s.w * 0.25)) ** 2 + ((y - s.y) / (s.w * 0.4)) ** 2 < 1 ||
        (s.half > 0 &&
          Math.abs(x - s.x) < s.half &&
          y > s.y + s.w * (s.member ? 0.42 : 0) &&
          y < (s.member ? s.foot : s.foot - 16)),
    );
  /** Not over a face, nor over what anybody is called, nor off the page. */
  const clear = ([x, y]: Point) =>
    x > 4 &&
    x < width - 4 &&
    them.every(
      (s) =>
        ((x - s.x) / (s.w * 0.5 + 3)) ** 2 + ((y - s.y + s.w * OVER) / (s.w * 0.58 + 2)) ** 2 > 1 &&
        !(Math.abs(x - s.x) < s.half + 3 && y > s.y && y < s.foot),
    );
  const all = [...strands]
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))
    .map((s) => ({ ...s, line: grown(along(s.path, bend), s.kind === 'wed' ? 0 : 2) }));
  const limbs: Limb[] = [];
  const leaves: Leaf[] = [];
  const ties: Tie[] = [];
  const put = (from: Point, a: number, size: number, hue: number) => {
    const there = (r: number): Point => [from[0] + Math.cos(a) * size * r, from[1] + Math.sin(a) * size * r]; // prettier-ignore
    if (!clear(there(0.55)) || !clear(there(1.05))) return;
    if (leaves.some((l) => Math.hypot(l.x - from[0], l.y - from[1]) < leaf * 0.6 && Math.abs(Math.cos((l.turn * Math.PI) / 180 - a)) > 0.5 && Math.cos((l.turn * Math.PI) / 180 - a) > 0)) return; // prettier-ignore
    if (ties.some((t) => Math.hypot(t.x - from[0], t.y - from[1]) < 9)) return;
    leaves.push({ x: f(from[0]), y: f(from[1]), turn: f((a * 180) / Math.PI), size: f(size), hue });
  };
  const hue = () => {
    const n = next();
    return n < 0.45 ? 0 : n < 0.75 ? 1 : 2;
  };
  // How thick the trunk is there: nothing that comes out of it is any thicker than it is.
  const stems = all.filter((s) => s.kind === 'stem').map((s) => s.line);
  const trunk = (y: number) => {
    const [near, end] = THICK.stem;
    const stem = stems.find((l) => (l[0][1] - y) * (l[l.length - 1][1] - y) <= 0);
    if (!stem) return Infinity;
    const [a, b] = [stem[0][1], stem[stem.length - 1][1]];
    return (end + (near - end) * (1 - (y - a) / (b - a)) ** 1.25) * thick;
  };
  /** Where each of them hangs from: just over their hair. */
  const hung: { at: Point; a: number; w: number }[] = [];
  for (const { key, kind, line } of all) {
    const [most, least] = THICK[kind].map((w) => w * thick);
    const root = kind === 'stem' ? Infinity : trunk(line[0][1]) * 0.86;
    const [from, to] = [Math.min(most, root), Math.min(least, root)];
    const wide = (i: number) => {
      const t = i / Math.max(1, line.length - 1);
      return to + (from - to) * (1 - t) ** 1.25;
    };
    const last = line[line.length - 1];
    const who = (kind !== 'stem' && seats.find((s) => Math.hypot(s.x - last[0], s.y - last[1]) < 9)) || null; // prettier-ignore
    let run: number[] = [];
    const drawn = () => {
      if (run.length > 2) {
        const [first, runs] = [run[0], run.map((i) => line[i])];
        limbs.push({
          key: `${key}-${first}`,
          kind,
          to: who,
          ...outline(runs, (i) => wide(first + i)),
        });
      }
      run = [];
    };
    line.forEach((p, i) => (behind(p) ? drawn() : run.push(i)));
    drawn();
    if (kind === 'wed') continue;
    if (!who) continue;
    let i = line.length - 1;
    const over = who.w * 0.7;
    const beside = who.w * 0.5;
    while (i > 1 && ((line[i][0] - last[0]) / beside) ** 2 + ((line[i][1] - last[1]) / over) ** 2 < 1) i--; // prettier-ignore
    if (kind === 'chosen') ties.push({ x: f(line[i][0]), y: f(line[i][1]), turn: f((facing(line, i) * 180) / Math.PI), w: wide(i) }); // prettier-ignore
    const j = Math.max(1, i - (kind === 'chosen' ? 2 : 0));
    hung.push({ at: line[j], a: facing(line, j), w: who.w });
  }
  if (!leaf) return { limbs, leaves, ties };
  // A pair to each of them, as there is on anything that hangs from a tree.
  for (const { at, a } of hung) {
    const way = next() < 0.5 ? -1 : 1;
    put(at, a + way * 0.95, leaf * (1 + next() * 0.18), hue());
    put(at, a - way * 1.2, leaf * (0.72 + next() * 0.14), hue());
  }
  for (const { kind, line } of all) {
    if (kind === 'wed') continue;
    let way = next() < 0.5 ? -1 : 1;
    const apart = kind === 'stem' ? 74 : 62;
    // Not where they all come out of the one place.
    for (
      let i = kind === 'stem' ? 5 : 9;
      i < line.length - 2;
      i += Math.ceil((apart + next() * 16) / STEP)
    ) {
      way = -way;
      if (behind(line[i])) continue;
      const on = i / line.length;
      const size = leaf * (0.95 - on * 0.3 + next() * 0.3) * (kind === 'side' ? 0.7 : 1);
      put(line[i], facing(line, i) + way * (0.55 + next() * 0.45), size, hue());
    }
  }
  return { limbs, leaves, ties };
}
