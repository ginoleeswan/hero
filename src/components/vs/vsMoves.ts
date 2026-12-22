// How each VS arrives. Every one is over in ARRIVE_MS with the two halves
// meeting at STRIKE_MS, which is when to make a noise or shake something. The
// numbers are shares of the sticker's own size, so it is the same move at any.
import type { VsKind } from '../../lib/debate/vs';

export const ARRIVE_MS = 760;
const STRIKE = 40;
export const STRIKE_MS = (ARRIVE_MS * STRIKE) / 100;

/** Where a piece is: across, down, turn, size, and whether it can be seen. */
type At = [x: number, y: number, turn?: number, scale?: number, opacity?: number];
/** By how far through it is, out of 100. Missing at the end means home. */
type Track = Record<number, At>;
export type Piece = 'v' | 's' | 'bolt';

const HOME: At = [0, 0];
/** Along the tear, up and to the right. */
const up = (k: number): [number, number] => [0.41 * k, -k];

const MOVES: Record<VsKind, Record<Piece, Track>> = {
  // They run at each other and it goes off between them.
  lava: {
    v: { 0: [-2.4, 0.1, -30], [STRIKE]: [0.03, 0, 4], 52: [-0.13, 0, -7], 72: HOME },
    s: { 0: [2.4, -0.1, 30], [STRIKE]: [-0.03, 0, -4], 52: [0.13, 0, 7], 72: HOME },
    bolt: {
      0: [0, 0, 0, 0.2, 0],
      [STRIKE - 1]: [0, 0, 0, 0.2, 0],
      [STRIKE + 5]: [0, 0, -6, 2.1, 1],
      58: [0, 0, 3, 0.86],
      74: HOME,
    },
  },
  // One block, dropped from a height. It cracks where it lands.
  stone: {
    v: { 0: [0, -2.6, -9, 1.5], [STRIKE]: [0, 0.05, 0, 1.04], 50: [-0.1, 0.02, -8], 70: HOME },
    s: { 0: [0, -2.6, -9, 1.5], [STRIKE]: [0, 0.05, 0, 1.04], 50: [0.1, 0.02, 8], 70: HOME },
    bolt: {
      0: [0, -0.5, 0, 0.1, 0],
      [STRIKE]: [0, -0.5, 0, 0.1, 0],
      54: [0, 0, 0, 1.35, 1],
      70: HOME,
    },
  },
  // Two plates ground past one another until they jam.
  steel: {
    v: { 0: [...up(2.3)], [STRIKE]: [...up(-0.12)], 58: [...up(0.05)], 74: HOME },
    s: { 0: [...up(-2.3)], [STRIKE]: [...up(0.12)], 58: [...up(-0.05)], 74: HOME },
    bolt: {
      0: [0, 0, 0, 0.4, 0],
      16: [0, 0, 0, 1.5, 1],
      24: [0, 0, 0, 0.8, 0.4],
      [STRIKE]: [0, 0, 4, 1.9, 1],
      54: [0, 0, -3, 0.9, 0.7],
      70: HOME,
    },
  },
  // The sword first. The letters are what it leaves.
  blade: {
    v: {
      0: [0.2, 0, 0, 0.6, 0],
      [STRIKE - 4]: [0.2, 0, 0, 0.6, 0],
      [STRIKE + 4]: [0.05, 0, 0, 0.95, 1],
      58: [-0.14, 0.02, -5],
      76: HOME,
    },
    s: {
      0: [-0.2, 0, 0, 0.6, 0],
      [STRIKE - 4]: [-0.2, 0, 0, 0.6, 0],
      [STRIKE + 4]: [-0.05, 0, 0, 0.95, 1],
      58: [0.14, -0.02, 5],
      76: HOME,
    },
    bolt: {
      0: [...up(3.4), 0, 1.25],
      [STRIKE]: [...up(-0.16), 0, 1.12],
      56: [...up(0.04)],
      70: HOME,
    },
  },
  // Out of nothing, each circling the other.
  cosmic: {
    v: { 0: [0.7, 0.3, -300, 0, 0], 22: [-0.5, -0.36, -130, 0.7, 1], [STRIKE]: [0, 0, 6, 1.12], 56: [-0.08, 0, -4], 74: HOME }, // prettier-ignore
    s: { 0: [-0.7, -0.3, -300, 0, 0], 22: [0.5, 0.36, -130, 0.7, 1], [STRIKE]: [0, 0, 6, 1.12], 56: [0.08, 0, 4], 74: HOME }, // prettier-ignore
    bolt: {
      0: [0, 0, -200, 0, 0],
      [STRIKE - 4]: [0, 0, -40, 0.3, 0],
      [STRIKE + 6]: [0, 0, 8, 1.8, 1],
      60: [0, 0, -2, 0.9],
      74: HOME,
    },
  },
};

const pose = ([x, y, turn = 0, scale = 1, opacity = 1]: At, w: number, h: number) => ({
  opacity,
  transform: [{ translateX: x * w }, { translateY: y * h }, { rotate: `${turn}deg` }, { scale }],
});

/** Keyframes for one piece of a VS this size. */
export const arrival = (kind: VsKind, piece: Piece, w: number, h: number): object =>
  Object.fromEntries(
    Object.entries({ ...MOVES[kind][piece], 100: HOME }).map(([at, where]) => [
      `${at}%`,
      pose(where, w, h),
    ]),
  );
