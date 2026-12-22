// Where everybody goes around whoever is in the middle: who is with them down one side and who
// is against them down the other, on a curve, with room under each for a name. And the thread
// to each of them. Everybody is where the middle of their head is, and as big as their head.
import { crownOf } from '../debate/stand';
import type { Group, Side, Tie } from './circles';

export interface Point {
  x: number;
  y: number;
}
export interface Seat extends Point {
  tie: Tie;
  side: Side;
  /** From the top. */
  row: number;
  /** At whoever is in the middle. */
  looks: 'left' | 'right';
  /** From the middle to them. */
  thread: string;
}
export interface WebLayout {
  width: number;
  height: number;
  middle: Point;
  /** One head, for whoever is in the middle and for everybody else. */
  unit: number;
  head: number;
  /** How wide a name can be under the middle, and be clear of whoever is on either side of it. */
  between: number;
  seats: Seat[];
}

/** How much there is of somebody over their eyes and under them, in heads. */
export const OVER = 1.2;
export const UNDER = 1.05;
/** The one in the middle goes down further, to the shoulders. */
export const CHEST = 1.5;
/**
 * Everybody's head is as big as everybody else's, until it is their hair that is too tall for
 * where they are: at a side, under somebody's name, or in the middle, under the field.
 */
const TALLEST = { side: 1.5, middle: 1.62 };
export const fits = (id: string, size: number, where: keyof typeof TALLEST): number =>
  size * Math.min(1, TALLEST[where] / crownOf(id));
/** Two lines of words. */
const WORDS = { wide: 48, small: 40 };
/** The name of whoever is in the middle, and what is under it. */
export const NAMED = { wide: 78, small: 56 };
/** The ones above and below are this much nearer than the one in the middle. */
const CURVE = 0.86;
/** How far off straight a thread hangs. */
const HANG = 0.16;

export function webLayout(width: number, groups: Group[]): WebLayout {
  const wide = width >= 520;
  const kind = wide ? 'wide' : 'small';
  const unit = Math.round(wide ? Math.min(164, width * 0.24) : Math.min(108, width * 0.262));
  const head = Math.round(wide ? Math.min(72, width * 0.112) : Math.min(54, width * 0.136));
  const step = head * (OVER + UNDER) + WORDS[kind] - head * 0.2;
  const tall = unit * (OVER + CHEST) + NAMED[kind] * 0.8;
  const height = Math.ceil(Math.max(step * 3, tall));
  const middle = { x: width / 2, y: (height - tall) / 2 + unit * OVER };
  const reach = Math.min(width / 2 - head * (wide ? 1.3 : 0.98), unit + head * 2.4);

  // One lot of people is both sides.
  const [first = [], second = []] =
    groups.length === 1 ? halves(groups[0]) : groups.map((g) => g.ties.map((tie) => ({ tie, side: g.side }))); // prettier-ignore
  const column = (all: { tie: Tie; side: Side }[], way: -1 | 1): Seat[] =>
    all.slice(0, 3).map((one, i, { length }) => {
      const from = i - (length - 1) / 2;
      const far = Math.abs(from) > 0.6 ? CURVE : 1;
      // Not on a phone, where they are as near the edge as they go already.
      const at = {
        x: middle.x + way * reach * (wide ? far : 1),
        y: height / 2 + from * step - (UNDER - OVER) * head * 0.5 - WORDS[kind] / 2,
      };
      // Over the top to the ones above, and under to the rest.
      const hang = (from < -0.1 ? -1 : 1) * HANG * Math.abs(at.x - middle.x);
      const bent = { x: (at.x + middle.x) / 2, y: (at.y + middle.y) / 2 + hang };
      return {
        ...one,
        ...at,
        row: i,
        looks: way < 0 ? 'right' : 'left',
        thread: `M${put(middle)} Q${put(bent)} ${put(at)}`,
      };
    });
  const between = 2 * (reach * (wide ? CURVE : 1) - head * (wide ? 1.12 : 1.02));
  return {
    width,
    height,
    middle,
    unit,
    head,
    between,
    seats: [...column(first, -1), ...column(second, 1)],
  };
}

const put = ({ x, y }: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

function halves({ ties, side }: Group) {
  const all = ties.map((tie) => ({ tie, side }));
  const half = Math.ceil(Math.min(6, all.length) / 2);
  return [all.slice(0, half), all.slice(half)];
}
