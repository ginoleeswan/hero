// The daily matchup's reads, started before the page knows it needs them.
//
// Today's Matchup used to be a staircase: wait for the explore bundle, THEN
// read the curated pair, THEN its verdict, and only once the card had mounted,
// the vote tally the "Who would win?" buttons wait on. Three round trips in a
// row behind the slowest request on the page. None of them depends on the
// bundle: the curated row names both heroes, and the ids are all the other two
// reads need. So the chain starts at mount and usually finishes first.
import { getDailyDebate, type DailyDebate } from './db/dailyDebate';
import { getCachedVerdict } from './db/verdicts';
import { getMatchupTallyV2, type MatchupTally } from './db/matchupVotes';
import { getVoterKey } from './voterKey';

export interface DailyOpening {
  /** Today's curated pair, or null when there is no row (or the read failed). */
  debate: DailyDebate | null;
  /** The pair's cached verdict; null when there is no pair or none is cached. */
  verdict: string | null;
}

/** The curated pair and its cached verdict. `onPair` fires as soon as the pair
 *  is known, so a caller can start work that only needs the ids. */
export async function loadDailyOpening(
  date: string,
  onPair?: (heroAId: string, heroBId: string) => void,
): Promise<DailyOpening> {
  const debate = await getDailyDebate(date);
  if (!debate) return { debate: null, verdict: null };
  onPair?.(debate.heroAId, debate.heroBId);
  return { debate, verdict: await getCachedVerdict(debate.heroAId, debate.heroBId) };
}

/** Long enough to outlast a slow first load; short enough that a tally nobody
 *  collected is never shown as current. */
const PRIMED_TTL_MS = 30_000;

const primed = new Map<string, { at: number; tally: Promise<MatchupTally | null> }>();

// Order matters: a tally is relative to the (a, b) it was asked for.
const pairKey = (a: string, b: string): string => `${a}:${b}`;

/** Start reading a pair's tally before the card that shows it has mounted. */
export function primeMatchupTally(a: string, b: string): void {
  const tally = getVoterKey().then((voterKey) => getMatchupTallyV2(a, b, voterKey));
  // Handled here because it may never be collected; whoever does collect it
  // still sees the rejection.
  tally.catch(() => {});
  primed.set(pairKey(a, b), { at: Date.now(), tally });
}

/** Collect a primed tally, once. Null when there is none, or it has gone stale
 *  — the caller reads it the ordinary way. */
export function takePrimedTally(a: string, b: string): Promise<MatchupTally | null> | null {
  const entry = primed.get(pairKey(a, b));
  if (!entry) return null;
  primed.delete(pairKey(a, b));
  return Date.now() - entry.at <= PRIMED_TTL_MS ? entry.tally : null;
}

/** Forget a pair's primed tally: a vote has just made it wrong. */
export function dropPrimedTally(a: string, b: string): void {
  primed.delete(pairKey(a, b));
  primed.delete(pairKey(b, a));
}
