// Where everybody goes around whoever is in the middle: who is with them down one side and who
// is against them down the other, on a curve, with room under each for a name.
import type { Box } from '../game/packetLayout';
import type { Group, Side, Tie } from './circles';

export interface Seat {
  tie: Tie;
  side: Side;
  /** The middle of their picture. */
  x: number;
  y: number;
}
export interface WebLayout {
  height: number;
  frame: Box;
  tile: number;
  seats: Seat[];
}

/** From the middle of one to the middle of the next, less the picture: two lines of words. */
const UNDER = { wide: 58, small: 50 };
/** The ones above and below are this much nearer than the one in the middle. */
const CURVE = 0.88;
/** The name of whoever is in the middle, under them. */
export const NAMED = { wide: 78, small: 58 };

export function webLayout(width: number, groups: Group[]): WebLayout {
  const wide = width >= 520;
  const kind = wide ? 'wide' : 'small';
  const frameW = wide ? Math.min(236, width * 0.36) : Math.min(152, width * 0.41);
  const frameH = Math.round((frameW * 4) / 3);
  const tile = Math.round(wide ? Math.min(92, width * 0.14) : Math.min(72, width * 0.195));
  const step = tile + UNDER[kind];
  const height = Math.max(step * 2 + tile + UNDER[kind], frameH + NAMED[kind] + 8);
  // The frame and the name under it, as one, are in the middle.
  const top = (height - frameH - NAMED[kind]) / 2;
  const frame = { x: (width - frameW) / 2, y: top, w: frameW, h: frameH };
  const middle = (height - UNDER[kind]) / 2;
  const reach = Math.min(width / 2 - tile / 2 - (wide ? 24 : 8), frameW * 0.5 + 170);

  // One lot of people is both sides.
  const [first = [], second = []] =
    groups.length === 1 ? halves(groups[0]) : groups.map((g) => g.ties.map((tie) => ({ tie, side: g.side }))); // prettier-ignore
  const column = (all: { tie: Tie; side: Side }[], way: -1 | 1): Seat[] =>
    all.slice(0, 3).map((one, i, { length }) => {
      const from = i - (length - 1) / 2;
      const far = Math.abs(from) > 0.6 ? CURVE : 1;
      // Not on a phone, where they are as near the edge as they go already.
      return { ...one, x: width / 2 + way * reach * (wide ? far : 1), y: middle + from * step };
    });
  return { height, frame, tile, seats: [...column(first, -1), ...column(second, 1)] };
}

function halves({ ties, side }: Group) {
  const all = ties.map((tie) => ({ tie, side }));
  const half = Math.ceil(Math.min(6, all.length) / 2);
  return [all.slice(0, half), all.slice(half)];
}
