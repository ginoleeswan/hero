// Everybody somebody knows, going round them: enemies on one side, friends on the other and
// family between the two, with the closest of each on the inside. And where the two of them
// stand when somebody has been picked: an enemy face to face, a friend side by side.
import {
  subjectBlurb,
  subjectKind,
  subjectRelation,
  type Neighborhood,
  type NeighborNode,
} from '../db/heroes/neighborhood';
import { famousPair } from '../debate/famous';
import { frontOf } from '../debate/stand';
import { LAST, stands } from '../debate/stands';

export type Side = 'friend' | 'foe' | 'kin';
export interface Known {
  node: NeighborNode;
  side: Side;
  /** What they are, where it says so: a son, a cousin. */
  word: string | null;
  note: string | null;
}
/** The middle of a head, how big it is, and which way it looks. */
export interface Pose {
  x: number;
  y: number;
  size: number;
  looks: 'left' | 'right';
}

const opposite = (a: string | null, b: string | null) =>
  (a === 'good' && b === 'bad') || (a === 'bad' && b === 'good');

/** Everybody but them, and the ones anybody would think of first. */
export function knownOf({ nodes, edges }: Neighborhood, id: string, from?: string): Known[] {
  const me = nodes.find((n) => n.id === id);
  if (!me) return [];
  const sideOf = (n: NeighborNode): Side => {
    const kind = subjectKind(edges, id, n.id);
    // The records are every comic there has ever been, and Joker was in the Justice League.
    if (kind === 'enemy' || famousPair(id, n.id)) return 'foe';
    if (kind === 'family') return 'kin';
    return opposite(me.alignment, n.alignment) ? 'foe' : 'friend';
  };
  const known = nodes
    .filter((n) => n.id !== id)
    .map((node): Known => ({
      node,
      side: sideOf(node),
      word: subjectRelation(edges, id, node.id),
      note: subjectBlurb(edges, id, node.id),
    }));
  const rank = ({ node: n, side, note }: Known) => {
    // Whoever they have just come from is always there to go back to.
    if (n.id === from) return -200;
    if (famousPair(id, n.id)) return -100;
    // Somebody with no picture at all is the last of anybody.
    const seen = n.avatar_url ? (stands(n.id) && !LAST.has(n.id) ? 0 : 8) : n.portrait_url ? 40 : 80; // prettier-ignore
    return seen + (note ? 0 : 4) + (side === 'foe' && !opposite(me.alignment, n.alignment) ? 8 : 0);
  };
  return known.sort(
    (a, b) => rank(a) - rank(b) || (b.node.fame_score ?? 0) - (a.node.fame_score ?? 0),
  );
}

export interface Room {
  width: number;
  /** Where there is nothing else on the screen. */
  top: number;
  bottom: number;
}
/** Where somebody is on the way round, with nought at the front, and on which ring. */
export interface Seat {
  id: string;
  angle: number;
  ring: number;
}
export interface Orbit {
  x: number;
  y: number;
  /** The outer ring, which is as near a circle as the screen lets it be. */
  rx: number;
  ry: number;
  /** Their face, and everybody else's. */
  mine: number;
  size: number;
  seats: Seat[];
}

/** The inner ring is for whoever is closest to them. */
const INNER = 0.6;
/** Between the friends, the family and the enemies. */
const GAP = 0.3;
/** The way round: enemies on the right, family at the back, friends on the left. */
const ROUND: Side[] = ['foe', 'kin', 'friend'];

/** So many places between them, by how many of each there are, and nobody left with none. */
function share(counts: number[], places: number): number[] {
  const all = counts.reduce((a, b) => a + b, 0);
  if (all <= places) return counts;
  const got = counts.map((n) => Math.min(n, Math.max(n > 0 ? 2 : 0, Math.floor((n / all) * places)))); // prettier-ignore
  for (let left = places - got.reduce((a, b) => a + b, 0); left > 0; left--) {
    const i = counts.reduce((most, n, k) => (n - got[k] > counts[most] - got[most] ? k : most), 0);
    got[i]++;
  }
  return got;
}

/** All of them, or only the ones who are one thing to them, in which case there is room for more. */
export function orbitOf(known: Known[], room: Room, only: Side | null = null): Orbit {
  const { width, top, bottom } = room;
  const wide = width >= 700;
  const height = bottom - top;
  const size = Math.round(wide ? Math.min(82, height * 0.14) : Math.min(58, height * 0.112));
  const rx = Math.min(width / 2 - size * (wide ? 1.1 : 0.62), 560);
  const ry = height / 2 - size * 0.72;
  const [outer, inner] = wide ? [16, 9] : height < 480 ? [10, 5] : [12, 7];

  const sides = ROUND.filter((s) => !only || s === only).map((s) => known.filter((k) => k.side === s)); // prettier-ignore
  const counts = share(sides.map((s) => s.length), outer + inner); // prettier-ignore
  const total = counts.reduce((a, b) => a + b, 0);
  const some = counts.filter((n) => n > 0).length;
  const gap = some > 1 ? GAP : 0;
  const each = total ? (Math.PI * 2 - gap * some) / total : 0;

  const seats: Seat[] = [];
  let from = gap / 2;
  counts.forEach((n, side) => {
    if (n === 0) return;
    const span = each * n;
    const near = total <= 7 ? 0 : Math.round((n * inner) / (outer + inner));
    const rings = [sides[side].slice(0, near), sides[side].slice(near, n)];
    rings.forEach((who, r) =>
      who.forEach(({ node }, i) =>
        seats.push({
          id: node.id,
          angle: from + (span * (i + 0.5)) / who.length,
          // With only a few of them there is one ring, and it is not at the edge of the screen.
          ring: total <= 7 ? 0.84 : r === 0 ? INNER : 1,
        }),
      ),
    );
    from += span + gap;
  });
  return {
    x: width / 2,
    y: (top + bottom) / 2,
    rx,
    ry,
    mine: Math.round(Math.min(size * 2.1, height * 0.25)),
    size,
    seats,
  };
}

/** Where that is on the screen once it has been spun this far round and brought this near. */
export function placeOf(
  { angle, ring }: Pick<Seat, 'angle' | 'ring'>,
  { x, y, rx, ry }: Pick<Orbit, 'x' | 'y' | 'rx' | 'ry'>,
  spin: number,
  zoom = 1,
) {
  const [across, near] = [Math.sin(angle + spin), Math.cos(angle + spin)];
  return {
    x: x + across * rx * ring * zoom,
    y: y + near * ry * ring * zoom,
    /** One at the very front, and minus one at the back. */
    near,
    scale: (0.94 + near * 0.2) * zoom,
  };
}

/** From the end of a nose back to the middle of a head. */
export const TO_NOSE = 0.75;

/** The two of them, and nobody else: face to face, or side by side. */
export function pairOf(
  id: string,
  other: string,
  facing: boolean,
  { x, y, size }: { x: number; y: number; size: number },
): [Pose, Pose] {
  const me = { y, size, looks: 'right' as const };
  if (!stands(id) || !stands(other)) {
    const by = size * 1.02;
    return [
      { ...me, x: x - by },
      { ...me, x: x + by, looks: facing ? 'left' : 'right' },
    ];
  }
  const [mine, more] = [frontOf(id), frontOf(other)];
  if (facing)
    return [
      { ...me, x: x - size * (0.24 + mine + TO_NOSE) },
      { ...me, x: x + size * (0.24 + more + TO_NOSE), looks: 'left' },
    ];
  // Far enough forward that all of the face of the one behind is there to see.
  const step = 1.1 + mine + more;
  return [
    { ...me, x: x - (size * step) / 2 },
    { ...me, x: x + (size * step) / 2 },
  ];
}

/** The order they go round in, and whoever is being looked at if there was no seat for them. */
export function lineOf({ seats }: Pick<Orbit, 'seats'>, focus: string): string[] {
  const ids = [...seats].sort((a, b) => a.angle - b.angle).map((s) => s.id);
  return ids.includes(focus) ? ids : [focus, ...ids];
}

export interface Row {
  /** The middle of it, which is the gap whoever is being looked at came out of. */
  x: number;
  y: number;
  /** Of one face. */
  size: number;
  /** From the middle of one to the middle of the next. */
  gap: number;
}

/**
 * The web while two of them are being looked at: folded up into one row under them, still in
 * the order it goes round in, so that the next person is always there to go on to. Whoever was
 * before them is on the left and whoever is after them on the right.
 */
export function rowOf(
  ids: string[],
  focus: string,
  row: Pick<Row, 'x' | 'gap'>,
): Map<string, number> {
  const at = ids.indexOf(focus);
  const n = ids.length;
  const seats = new Map<string, number>();
  if (at < 0) return seats;
  const after = Math.ceil((n - 1) / 2);
  for (let i = 1; i < n; i++) {
    const step = i <= after ? i - 0.5 : i - n + 0.5;
    seats.set(ids[(at + i) % n], row.x + step * row.gap);
  }
  return seats;
}
