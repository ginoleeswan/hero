// How the VS arrives in a fight. There are five ways, each with its own light and sound
// (components/vs), named after what they feel like. What the two of them are both best at
// picks it, so a contest of strength lands like stone and a contest of skill is a blade
// being drawn; and whichever was up last is never up next.
import { TESTS, type Fighter, type Test } from '../clash/clash';

export const VS_KINDS = ['lava', 'steel', 'stone', 'blade', 'cosmic'] as const;
export type VsKind = (typeof VS_KINDS)[number];

const MADE_OF: Record<Test, VsKind> = {
  strength: 'stone',
  speed: 'cosmic',
  brains: 'cosmic',
  toughness: 'steel',
  power: 'lava',
  skill: 'blade',
};

/** All five, the most fitting first. `totals` are the two sides added up, by test. */
export function vsOrder(totals: Partial<Record<Test, number>>, seed: string): VsKind[] {
  // Level scores are common, and so is nobody having any: the names settle it.
  let hash = 7;
  for (const c of seed) hash = (hash * 31 + c.charCodeAt(0)) % 9973;
  const turn = <T>(list: readonly T[]) => list.map((_, i) => list[(i + hash) % list.length] as T);
  const best = turn(TESTS)
    .filter((test) => (totals[test] ?? 0) > 0)
    .sort((a, b) => (totals[b] ?? 0) - (totals[a] ?? 0));
  return [...new Set([...best.map((test) => MADE_OF[test]), ...turn(VS_KINDS)])];
}

/** For people from the squads, who carry their numbers in the order of the tests. */
export function vsOrderFor(...sides: Fighter[][]): VsKind[] {
  const everyone = sides.flat();
  const totals = Object.fromEntries(
    TESTS.map((test, i) => [test, everyone.reduce((sum, f) => sum + (f.stats[i] ?? 0), 0)]),
  );
  return vsOrder(totals, everyone.map((f) => f.id).join());
}

let last: VsKind | null = null;

/** The best one that is not the one they have just seen. */
export function nextVs(order: readonly VsKind[]): VsKind {
  last = order.find((kind) => kind !== last) ?? order[0];
  return last;
}
