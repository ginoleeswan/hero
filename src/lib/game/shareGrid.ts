// Builds the spoiler-free result players share after opening the daily packet:
// the packet's number, a row of the stickers they kept, and the link.
//
// The link is the whole point of the format. Wordle's growth loop is not the
// emoji grid, it is the third line: a grid with no URL is a score nobody can
// act on, and this one did not even name the app it came from. Pure + tested.
import { shareLink } from '../share';
import type { Outcome } from '../clash/clash';
import { CLUE_KINDS } from './packets';

export function buildShareGrid(opts: {
  number: number;
  /** Stickers still on the packet when it was opened. */
  left: number;
  solved: boolean;
}): string {
  const { number, left, solved } = opts;
  const kept = solved ? left : 0;
  const row = '🟧'.repeat(kept) + '⬛'.repeat(CLUE_KINDS.length - kept);
  const score = !solved
    ? 'This one got away'
    : left === 0
      ? 'Got it on the last guess'
      : `${left} ${left === 1 ? 'sticker' : 'stickers'} left`;
  return `Who's inside? Mythique No. ${number.toLocaleString('en-US')}\n${row}  ${score}\n${shareLink.daily()}`;
}

/** A team battle, one square a round, and a link that opens the same battle. */
export function buildClashShare(opts: {
  mine: string;
  theirs: string;
  outcomes: Outcome[];
  link: string;
}): string {
  const { mine, theirs, outcomes, link } = opts;
  const count = (o: Outcome) => outcomes.filter((x) => x === o).length;
  const row = outcomes.map((o) => (o === 'win' ? '🟧' : o === 'loss' ? '🟦' : '⬜')).join('');
  return `${mine} ${count('win')}–${count('loss')} ${theirs}\n${row}  Can you do better?\n${link}`;
}
