// What something on the stage is doing at every point of the scroll. Points are in screens
// scrolled since the stage was pinned, and anything a point leaves out is as it was at the
// one before. Pure: the browser does the moving, see components/landing/Scrub.

import { gone, speedsOf } from '../curve';

export interface Pose {
  /** Across and down from where it was laid out, in points. */
  x: number;
  y: number;
  /** How big, and how far round, in degrees. */
  s: number;
  r: number;
  /** How much of it can be seen. */
  o: number;
  /** How much of its width it is, for a line being drawn. */
  w: number;
}
/**
 * It goes from one to the next as smoothly as it can: slowly off from wherever it was still,
 * slowly up to wherever it stops, and straight through anything in between without a corner.
 * `linear` is for the first or the last stretch of it, where it is already on its way.
 */
export type Key = [at: number, pose: Partial<Pose>, ease?: 'linear'];

const REST: Pose = { x: 0, y: 0, s: 1, r: 0, o: 1, w: 1 };
/** Less than this cannot be seen, and should not be in the way of a finger either. */
const GONE = 0.01;

export interface Step extends Pose {
  at: number;
  linear: boolean;
}

/** Every point with nothing left out. */
export function fill(keys: Key[]): Step[] {
  let now = REST;
  return keys.map(([at, pose, ease]) => {
    now = { ...now, ...pose };
    return { ...now, at, linear: ease === 'linear' };
  });
}

/** Halfway between two points is halfway between two poses: for when it is not moving. */
export function poseAt(keys: Key[], at: number): Pose {
  const steps = fill(keys);
  const next = steps.findIndex((s) => s.at > at);
  if (next === 0) return steps[0];
  if (next < 0) return steps[steps.length - 1] ?? REST;
  const [a, b] = [steps[next - 1], steps[next]];
  const t = (at - a.at) / (b.at - a.at);
  const mix = (k: keyof Pose) => a[k] + (b[k] - a[k]) * t;
  return { x: mix('x'), y: mix('y'), s: mix('s'), r: mix('r'), o: mix('o'), w: mix('w') };
}

const n = (v: number) => Number(v.toFixed(3));
/** A thousandth of the size of something 1500 points high is a point and a half. */
const fine = (v: number) => Number(v.toFixed(6));
export const transformOf = ({ x, y, s, r, w }: Pose): string =>
  `translate3d(${n(x)}px, ${n(y)}px, 0px) rotate(${n(r)}deg) scale(${fine(s * w)}, ${fine(s)})`;
export const isGone = ({ o }: Pose): boolean => o <= GONE;

export interface Frame {
  offset: number;
  transform: string;
  opacity: number;
  easing: string;
}
export interface Seen {
  offset: number;
  visibility: 'visible' | 'hidden';
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const PARTS = ['x', 'y', 's', 'r', 'o', 'w'] as const;
type Part = (typeof PARTS)[number];

/** As many straight lines as it takes for nobody to be able to see that they are. */
const piecesOf = (long: number) => Math.min(40, Math.max(6, Math.ceil(long * 120)));
const SAME = 0.004;

/** From one point to the next, in one curve if every part of it can share one. */
function curved(steps: Step[]): (Pose & { at: number; easing: string })[] {
  const at = steps.map((s) => s.at);
  const [comes, goes] = [steps[0].linear, steps[Math.max(0, steps.length - 2)].linear];
  const speeds = Object.fromEntries(
    PARTS.map((k) => [k, speedsOf({ at, values: steps.map((s) => s[k]), comes, goes })]),
  ) as Record<Part, number[]>;
  return steps.flatMap((a, i) => {
    const b = steps[i + 1];
    if (!b) return [{ ...a, easing: 'linear' }];
    const long = b.at - a.at;
    const going = PARTS.filter((k) => a[k] !== b[k]);
    // How fast it leaves and gets there, where one is as fast as it goes on average.
    const ends = going.map((k) => [speeds[k][i], speeds[k][i + 1]].map((v) => (v * long) / (b[k] - a[k]))); // prettier-ignore
    if (going.length === 0 || long <= 0) return [{ ...a, easing: 'linear' }];
    const [[out, home]] = ends;
    if (ends.every(([p, q]) => Math.abs(p - out) < SAME && Math.abs(q - home) < SAME)) {
      return [{ ...a, easing: `cubic-bezier(0.333333, ${fine(out / 3)}, 0.666667, ${fine(1 - home / 3)})` }]; // prettier-ignore
    }
    const pieces = piecesOf(long);
    return Array.from({ length: pieces }, (_, j) => {
      const t = j / pieces;
      const pose = { ...a, at: a.at + long * t, easing: 'linear' };
      going.forEach((k, g) => {
        const [p, q] = ends[g];
        pose[k] = a[k] + (b[k] - a[k]) * gone(t, p, q);
      });
      return pose;
    });
  });
}

/**
 * The same, as the browser wants it, for a stage pinned for this many screens. What cannot be
 * seen is hidden as well, in an animation of its own so that the other one stays cheap: null
 * for something that is always there.
 */
export function framesOf(keys: Key[], screens: number): { move: Frame[]; seen: Seen[] | null } {
  // Whatever it did before the start, it has done.
  const steps = fill(keys).filter((s) => s.at >= 0);
  const [first, last] = [steps[0], steps[steps.length - 1]];
  const all = [
    ...(first.at > 0 ? [{ ...first, at: 0 }] : []),
    ...steps,
    ...(last.at < screens ? [{ ...last, at: screens }] : []),
  ];
  const move = curved(all).map((s) => ({
    offset: clamp(s.at / screens),
    transform: transformOf(s),
    opacity: n(s.o),
    easing: s.easing,
  }));
  const seen = all.some(isGone)
    ? all.map((s) => ({
        offset: clamp(s.at / screens),
        visibility: isGone(s) ? ('hidden' as const) : ('visible' as const),
      }))
    : null;
  return { move, seen };
}

/** As much of it as there is by then, for something that does not go on any further. */
export function upTo(keys: Key[], end: number): Key[] {
  const before = keys.filter(([at]) => at < end);
  return before.length === keys.length ? keys : [...before, [end, poseAt(keys, end)]];
}

/** A line that is one long, being drawn: how much of it is still to come. */
export function drawnOf([from, to]: [number, number], screens: number) {
  return [
    { offset: 0, strokeDashoffset: 1 },
    { offset: clamp(from / screens), strokeDashoffset: 1 },
    { offset: clamp(to / screens), strokeDashoffset: 0 },
    { offset: 1, strokeDashoffset: 0 },
  ];
}

/**
 * A window over something as big as itself, and what is in it: one goes one way and the other
 * goes back by as much, so that what is in it stays where it is and more and more of it can be
 * seen. Cutting a shape out of it would look the same, but no browser can do that without the
 * page's help, and it falls behind whatever is moving next to it.
 */
export function uncovered(
  way: 'up' | 'down',
  height: number,
  [from, to]: [number, number],
  steady = false,
): { window: Key[]; inside: Key[] } {
  const shut = way === 'down' ? -height : height;
  const keys = (y: number): Key[] => [
    steady ? [from, { y }, 'linear'] : [from, { y }],
    [to, { y: 0 }],
  ];
  return { window: keys(shut), inside: keys(-shut) };
}

/** Comes in, stays, and goes: from a little below and on up, unless it is told otherwise. */
export function passing(
  from: number,
  to: number,
  { by = 34, over = 0.2, out = over, drift = 0 }: { by?: number; over?: number; out?: number; drift?: number } = {}, // prettier-ignore
): Key[] {
  return [
    [from, { y: by, o: 0 }],
    [from + over, { y: drift, o: 1 }],
    [to - out, { y: -drift, o: 1 }],
    [to, { y: -by, o: 0 }],
  ];
}
