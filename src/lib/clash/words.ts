// What the ending of a battle says about it.
import type { Fighter, Score } from './clash';

export function headlineFor({ mine, theirs }: Score, them: string): string {
  if (mine === theirs) return `All square, ${mine}–${theirs}`;
  return mine > theirs ? `You won ${mine}–${theirs}` : `${them} won ${theirs}–${mine}`;
}

const total = (fighters: Fighter[]) =>
  fighters.reduce((sum, f) => sum + f.stats.reduce((a, b) => a + b, 0), 0) / fighters.length;

/** The sticker a win earns, when it was a win worth one. */
export function stampFor(
  { mine, theirs }: Score,
  rounds: number,
  [us, them]: [Fighter[], Fighter[]],
): 'flawless' | 'ko' | 'upset' | null {
  if (mine <= theirs) return null;
  if (mine === rounds) return 'flawless';
  if (total(us) < total(them) * 0.94) return 'upset';
  return mine - theirs >= 3 ? 'ko' : null;
}

/** What to make of the score, given the best that hand could have done. */
export function verdictFor({ mine, theirs }: Score, best: number, rounds: number): string {
  if (mine === rounds) return 'Every single round. Flawless.';
  if (mine >= best) return 'That squad can’t do any better.';
  const more = `Best possible: ${best}.`;
  if (mine > theirs) return more;
  return mine === theirs ? `So close. ${more}` : `It can be won. ${more}`;
}
