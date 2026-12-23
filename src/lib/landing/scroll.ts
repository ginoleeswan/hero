// What something on the stage is doing at every point of the scroll. Points are in screens
// scrolled since the stage was pinned, and anything a point leaves out is as it was at the
// one before. Pure: the browser does the moving, see components/landing/Scrub.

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
export type Key = [at: number, pose: Partial<Pose>, ease?: string];

const REST: Pose = { x: 0, y: 0, s: 1, r: 0, o: 1, w: 1 };
/** Between one point and the next: away gently, and gently home. */
const EASE = 'cubic-bezier(0.45, 0, 0.2, 1)';
/** Less than this cannot be seen, and should not be in the way of a finger either. */
const GONE = 0.01;

export interface Step extends Pose {
  at: number;
  ease: string;
}

/** Every point with nothing left out. */
export function fill(keys: Key[]): Step[] {
  let now = REST;
  return keys.map(([at, pose, ease]) => {
    now = { ...now, ...pose };
    // Null is what is left of one that was not said, once it has been written down and read back.
    return { ...now, at, ease: ease ?? EASE };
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
export const transformOf = ({ x, y, s, r, w }: Pose): string =>
  `translate3d(${n(x)}px, ${n(y)}px, 0px) rotate(${n(r)}deg) scale(${n(s * w)}, ${n(s)})`;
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
  const move = all.map((s) => ({
    offset: clamp(s.at / screens),
    transform: transformOf(s),
    opacity: n(s.o),
    easing: s.ease,
  }));
  const seen = all.some(isGone)
    ? all.map((s, i) => ({
        offset: move[i].offset,
        visibility: isGone(s) ? ('hidden' as const) : ('visible' as const),
      }))
    : null;
  return { move, seen };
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

/** All of it covered, and then none of it. Out past the sides, where there may be a glow. */
export function unrolled([from, to]: [number, number], screens: number) {
  // It can start above the top of it, and is all of it there when it is open.
  const shut = 'inset(-60px -60px calc(100% + 60px) -60px)';
  const open = 'inset(-60px -60px -60px -60px)';
  return [
    { offset: 0, clipPath: shut },
    { offset: clamp(from / screens), clipPath: shut },
    { offset: clamp(to / screens), clipPath: open },
    { offset: 1, clipPath: open },
  ];
}

/** None of it, and then all of it, from this point outwards. */
export function bloomed(
  [x, y]: [number, number],
  reach: number,
  [from, to]: [number, number],
  screens: number,
) {
  const [shut, open] = [0, reach].map((r) => `circle(${n(r)}px at ${n(x)}px ${n(y)}px)`);
  return [
    { offset: 0, clipPath: shut },
    { offset: clamp(from / screens), clipPath: shut },
    { offset: clamp(to / screens), clipPath: open },
    { offset: 1, clipPath: open },
  ];
}

/** Comes in, stays, and goes: from a little below and on up, unless it is told otherwise. */
export function passing(
  from: number,
  to: number,
  { by = 34, over = 0.2, out = over, drift = 0 }: { by?: number; over?: number; out?: number; drift?: number } = {}, // prettier-ignore
): Key[] {
  return [
    [from, { y: by, o: 0 }],
    [from + over, { y: drift, o: 1 }, 'linear'],
    [to - out, { y: -drift, o: 1 }],
    [to, { y: -by, o: 0 }],
  ];
}
