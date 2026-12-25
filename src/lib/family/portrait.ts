// A picture of a family: as many of them as have been painted, standing together and all looking
// the same way, with their eyes level and their faces the same size. Two of them face to face is
// a fight, and that is what the Arena is for. Whoever has been cut out of their painting down to
// the shoulders is there as they are, and whoever has not is there as their head.
import type { Placed } from '../character/lineup';
import { stand, topOf, whole, type Standing } from '../debate/stand';
import { stands } from '../debate/stands';
import { isHeld } from '../landing/frame';
import faces from './headFaces.json';
import { headOf } from './heads';

const FACES = faces as unknown as Record<string, [nose: number, eyes: number, size: number]>;
/** Where they are on most heads, for a helmet or a mask that nobody has measured. */
const MOST: [number, number, number] = [850, 480, 340];

export interface Sitter {
  id: string;
  name: string;
}
export interface Sat extends Placed {
  /** The picture of only their head, for whoever there is no more of. */
  head: string | null;
  /** Where their head is, for pressing: the picture of them goes on a good way past it. */
  hit: { x: number; y: number; w: number; h: number };
}

/** Down to the shoulders, and all of the top of them. */
const full = (id: string) => stands(id) && whole(id);
/** Damian Wayne's hood goes on past the side of his painting, and there it stops dead. */
const CROPPED = new Set(['cv-42413']);
/** Whoever there is a picture of, and it is one that may be made something of. */
export const sits = (id: string): boolean =>
  !isHeld(id) && !CROPPED.has(id) && (full(id) || headOf(id) !== null);

function headAt(
  id: string,
  { x, y, size, looks }: { x: number; y: number; size: number; looks: 'left' | 'right' },
): Standing {
  const [nose, eyes, face] = (FACES[id] ?? MOST).map((v) => v / 1000);
  const w = size / face;
  return {
    x: looks === 'right' ? x - nose * w : x - (1 - nose) * w,
    y: y - eyes * w,
    w,
    h: w,
    flip: looks === 'left',
    painted: 'right',
    cut: false,
    capped: false,
  };
}

const put = (
  id: string,
  at: { x: number; y: number; size: number; looks: 'left' | 'right' },
): Sat | null => {
  const spot = full(id) ? stand(id, at) : headAt(id, at);
  const { x, y, size, looks } = at;
  const up = Math.min(crownOver(id), 1.5) * size;
  const hit = { x: looks === 'right' ? x - size * 1.85 : x, y: y - up, w: size * 1.85, h: up + size * 1.05 }; // prettier-ignore
  return spot ? { id, spot, eyes: at.y, head: full(id) ? null : headOf(id), hit } : null;
};

/** How far over their eyes the top of them is, in heads. */
export function crownOver(id: string): number {
  if (full(id)) return topOf(id);
  const [, eyes, face] = FACES[id] ?? MOST;
  return (eyes - 30) / face;
}

/** From their nose to the back of their hair, in heads, and how close they stand in a row. */
const [LONG, STEP] = [2.15, 1.3];

/**
 * In one row, the front one first, in a window this big with this much room over the top of it.
 * All of them are in it, down to the hair of the first one, and it is them and not their noses
 * that are in the middle.
 */
export function inRow(
  people: Sitter[],
  { w, h, over, looks, clear = 4 }: { w: number; h: number; over: number; looks: 'left' | 'right'; clear?: number }, // prettier-ignore
): Sat[] {
  const n = people.length;
  const tallest = Math.max(...people.map((p) => crownOver(p.id)));
  const size = Math.min(h * 0.4, (w * 0.96) / (LONG + 0.1 + (n - 1) * STEP), (over + h - clear) / (tallest + (n - 1) * 0.1 + 1.45)); // prettier-ignore
  const step = n > 1 ? Math.min(size * 1.5, (w * 0.96 - size * (LONG + 0.1)) / (n - 1)) : 0;
  const first = (w - step * (n - 1) + size * (LONG - 0.1)) / 2;
  // Nobody has what is on their head cut off, and all of them come down together so that nobody has.
  const down = Math.max(over + h * 0.4, ...people.map((p, i) => crownOver(p.id) * size + clear + i * size * 0.1)); // prettier-ignore
  return people.flatMap(({ id }, i) => {
    const nose = first + step * i;
    return put(id, { x: looks === 'right' ? nose : w - nose, y: down - i * size * 0.1, size: size * (1 - i * 0.03), looks }) ?? []; // prettier-ignore
  });
}

/** Up from one row to the one behind it, and from one of them to the next, in heads. */
const [UP, APART] = [1.52, 1.86];
/** How much there is of the front row under their eyes. */
const UNDER = 1.62;

/** How many to a row, from the front: they are between one another, and never behind. */
const rowsOf = (n: number, tall: boolean): number[] => {
  if (n < 3) return [n];
  if (!tall || n < 5) return n === 3 ? [2, 1] : [n >> 1, n - (n >> 1)];
  return n === 5 ? [2, 1, 2] : n === 6 ? [3, 2, 1] : [2, 3, 2];
};

/**
 * In two rows, or in three where there is the height for it: whoever is best known in front.
 * The front one of them is the last in the list, so that is the order they are drawn in.
 */
export function inRows(
  people: Sitter[],
  { w, h, top, most, tall = false }: { w: number; h: number; top: number; most: number; tall?: boolean }, // prettier-ignore
): Sat[] {
  const rows = rowsOf(people.length, tall);
  /** Two rows of the same length are half a place out from one another. */
  const off = rows.map((n, i) => (n === rows[i + 1] ? 0.25 : n === rows[i - 1] ? -0.25 : 0));
  const across = Math.max(...rows.map((n, i) => n - 1 + Math.abs(off[i]) * 2)) * APART + 2.2;
  const tallest = Math.max(...people.map((p) => crownOver(p.id)), 1.2);
  const size = Math.min(most, (w * 0.98) / across, (h - top) / ((rows.length - 1) * UP + tallest + UNDER)); // prettier-ignore
  const eyes = h - size * UNDER;
  // From the back of the first of them to the nose of the last is what is in the middle.
  const middle = w / 2 + size * 0.86;
  let from = 0;
  const placed = rows.map((n, r) => {
    const who = people.slice(from, (from += n));
    // From the middle out, the best known first.
    const order = who.map((_, i) => i).sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2) || b - a); // prettier-ignore
    return who.map((p, i) => put(p.id, { x: middle + (order[i] - (n - 1) / 2 + off[r]) * size * APART, y: eyes - size * UP * r, size, looks: 'right' })).reverse(); // prettier-ignore
  });
  return placed
    .reverse()
    .flat()
    .filter((s): s is Sat => s !== null);
}
