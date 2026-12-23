// Two people facing each other in a small picture, with heads of the same size, both faces
// whole and nobody's hat off the top. Null when one of them has not been cut out.
import { frontOf, stand, topOf, type Standing } from './stand';

export interface LitPair {
  /** One for each of them. They are only different when one of them is meant to be bigger. */
  heads: [number, number];
  eyes: number;
  spots: [Standing, Standing];
}

/** From the eyes to under the chin, and then for them to run out into the floor, in heads. */
const CHIN = 0.95;
const FLOOR = 0.4;
/** How much smaller the small one is, when one of them is. Any less and it is a child. */
const SMALL = 0.6;

export function litPair(
  a: string,
  b: string,
  {
    width,
    height,
    between = 0.2,
    share = 0.26,
    small = false,
  }: {
    width: number;
    height: number;
    /** From the middle to the end of each nose, in heads. */
    between?: number;
    /** The most of the width one head is. */
    share?: number;
    /** The one on the left is a good deal smaller than the one on the right. */
    small?: boolean;
  },
): LitPair | null {
  // The same for everybody who is not taller than most, or no two cards would match.
  const crown = Math.max(1.2, topOf(a), topOf(b));
  const head = Math.min((height - 6) / (crown + CHIN + FLOOR), width * share);
  const spare = height - 6 - head * (crown + CHIN + FLOOR);
  const eyes = 6 + spare * 0.5 + head * crown;
  const heads: [number, number] = [small ? head * SMALL : head, head];
  const at = (id: string, i: 0 | 1) =>
    stand(id, {
      x: width / 2 + (i ? 1 : -1) * head * (between + frontOf(id)),
      // Somebody smaller is looking up at them, so their chins are nearer level than their eyes.
      y: eyes + (head - heads[i]) * 0.62,
      size: heads[i],
      looks: i ? 'left' : 'right',
    });
  const [left, right] = [at(a, 0), at(b, 1)];
  return left && right ? { heads, eyes, spots: [left, right] } : null;
}
