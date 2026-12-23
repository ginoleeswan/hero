// Two people facing each other in a small picture, with heads of the same size, both faces
// whole and nobody's hat off the top. Null when one of them has not been cut out.
import { atSide, backOf, frontOf, stand, topOf, whole, type Standing } from './stand';

export interface LitPair {
  /** One for each of them. They are only different when one of them is meant to be bigger. */
  heads: [number, number];
  eyes: number;
  spots: [Standing, Standing];
  /** Whether they come up out of the window, or are only to be seen through it. */
  out: [boolean, boolean];
}

/** From the eyes to under the chin, and then for them to run out into the floor, in heads. */
const CHIN = 0.95;
const FLOOR = 0.4;
/** How much smaller the small one is, when one of them is. Any less and it is a child. */
const SMALL = 0.6;
/** Between their eyes being level and their chins. */
const LOWER = 0.62;

export function litPair(
  a: string,
  b: string,
  {
    width,
    height,
    between = 0.2,
    share = 0.26,
    small = false,
    sill = 0,
  }: {
    width: number;
    height: number;
    /** From the middle to the end of each nose, in heads. */
    between?: number;
    /** The most of the width one head is. */
    share?: number;
    /** The one on the left is a good deal smaller than the one on the right. */
    small?: boolean;
    /** How far down a window on to them starts. Without one, they are on a stage. */
    sill?: number;
  },
): LitPair | null {
  // The same for everybody who is not taller than most, or no two cards would match.
  // Somebody small is further down as well, and that is by the size of the big one's head.
  const tops = [small ? topOf(a) * SMALL - (1 - SMALL) * LOWER : topOf(a), topOf(b)];
  const crown = Math.max(1.2, ...tops);
  // Over a window there is nothing behind them, so the back of nobody's head is cut off there.
  const back = Math.max(...[a, b].map((id) => between + frontOf(id) + backOf(id)));
  const head = Math.min(
    (height - 6) / (crown + CHIN + FLOOR),
    width * share,
    sill ? (width / 2 - 4) / back : Infinity,
  );
  const spare = height - 6 - head * (crown + CHIN + FLOOR);
  const place = (out: [boolean, boolean]): LitPair | null => {
    // Anybody who is not coming up out of it has to be all the way under the top of it.
    const under = tops.map((top, i) => (sill && !out[i] ? sill + 5 + head * top : 0));
    // But a chin matters more than the ends of a pair of ears.
    const eyes = Math.min(
      Math.max(6 + spare * 0.5 + head * crown, ...under),
      sill ? height - head * (CHIN + 0.2) : Infinity,
    );
    const heads: [number, number] = [small ? head * SMALL : head, head];
    const at = (id: string, i: 0 | 1) =>
      stand(id, {
        x: width / 2 + (i ? 1 : -1) * head * (between + frontOf(id)),
        // Somebody smaller is looking up at them, so their chins are nearer level than their eyes.
        y: eyes + (head - heads[i]) * LOWER,
        size: heads[i],
        looks: i ? 'left' : 'right',
      });
    const [left, right] = [at(a, 0), at(b, 1)];
    if (!left || !right) return null;
    const spots: [Standing, Standing] = sill
      ? [atSide(left, width, 'right'), atSide(right, width, 'left')]
      : [left, right];
    return { heads, eyes, spots, out };
  };
  const first = place([whole(a), whole(b)]);
  // There is no hiding a straight edge up over the window.
  const cut = first?.spots.map((s) => s.cut) ?? [];
  return sill && cut.some((c, i) => c && first?.out[i])
    ? place([whole(a) && !cut[0], whole(b) && !cut[1]])
    : first;
}
