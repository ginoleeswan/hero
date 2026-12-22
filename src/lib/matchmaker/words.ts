// The one sentence on the fight builder. It says what the next tap does, and it
// names whoever was just picked, so it is never the same page twice.
import type { Side, Size } from './types';

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five'];

export interface Asking {
  size: Size;
  turn: Side;
  /** Seats still open on the side whose turn it is. */
  open: number;
  /** Who leads each side, once somebody does. */
  captain: Record<Side, string | null>;
}

export function askFor({ size, turn, open, captain }: Asking): string {
  const other = captain[turn === 'a' ? 'b' : 'a'];
  if (size === 1) {
    if (turn === 'b') return captain.a ? `Who does ${captain.a} fight?` : 'Pick their fighter';
    return other ? `Who fights ${other}?` : 'Pick your fighter';
  }
  const side = turn === 'a' ? 'your' : 'their';
  if (open === size) return turn === 'b' ? 'Now pick their team' : 'Pick your team';
  const count = COUNT[open];
  return `${count[0].toUpperCase()}${count.slice(1)} more for ${side} team`;
}

/** What a side is called under its figures. */
export const sideName = (names: string[]): string =>
  names.length === 0 ? '' : names.length === 1 ? names[0] : `Team ${names[0]}`;
