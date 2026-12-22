// The daily debate, worked out: who each number favours, and what to say back to
// somebody who has just picked a side.
import { SQUADS, TESTS, type Fighter, type Test } from '../clash/clash';
import { stickerOf } from '../game/stickers';
import type { CrowdSplit, MatchupSide } from '../home/matchupVote';
import type { MatchupHero } from '../matchup';

const STAT = {
  strength: 'strength',
  speed: 'speed',
  brains: 'intelligence',
  toughness: 'durability',
  power: 'power',
  skill: 'combat',
} as const satisfies Record<Test, keyof MatchupHero>;

export interface Round {
  test: Test;
  /** Who it goes to, or null when they are level. */
  to: MatchupSide | null;
}

/** The six tests, less any that one of the two has no number for. */
export const judge = (a: MatchupHero, b: MatchupHero): Round[] =>
  TESTS.flatMap((test) => {
    const [x, y] = [a[STAT[test]], b[STAT[test]]];
    if (x == null || y == null) return [];
    return [{ test, to: x > y ? 'a' : y > x ? 'b' : null }];
  });

export const winsFor = (rounds: Round[], side: MatchupSide): number =>
  rounds.filter((r) => r.to === side).length;

/** Somebody without a sticker is framed instead, at a trading card's shape. */
const FRAMED = { ar: 0.78, tint: '#24424f' };

/** A debater as the battle stage draws them. */
export function fighterOf(hero: MatchupHero): Fighter {
  const cut = stickerOf(hero.id);
  const base = { id: hero.id, name: hero.name, stats: [], ...(cut ?? FRAMED) };
  return cut ? base : { ...base, photo: hero.portrait_url ?? hero.image_url };
}

/** What the page says once a side has been picked. */
export function debateWords(
  picked: MatchupSide,
  names: Record<MatchupSide, string>,
  rounds: Round[],
  crowd: CrowdSplit,
): { title: string; line: string } {
  const [a, b] = [winsFor(rounds, 'a'), winsFor(rounds, 'b')];
  const ahead = a > b ? 'a' : b > a ? 'b' : null;
  const line =
    rounds.length === 0
      ? ''
      : ahead
        ? `${names[ahead]} takes ${Math.max(a, b)} of ${rounds.length} on paper.`
        : 'Dead level on paper.';
  if (crowd.usingVotes) {
    const pct = picked === 'a' ? crowd.pctA : crowd.pctB;
    return { title: `${pct >= 50 ? '' : 'Only '}${pct}% are with you`, line };
  }
  if (rounds.length === 0) return { title: `You’re with ${names[picked]}`, line };
  if (!ahead) return { title: 'Too close to call', line };
  return { title: ahead === picked ? 'The numbers agree' : 'You like an underdog', line };
}

/** Everybody who can be dealt: the squads' fighters, once each. */
const DECK: Fighter[] = [
  ...new Map(SQUADS.flatMap((s) => s.fighters.map((f) => [f.id, f] as const))).values(),
].filter((f) => f.photo === undefined);
const TEAM_MATES = new Map<string, Set<string>>();
for (const squad of SQUADS) {
  for (const f of squad.fighters) {
    const mates = TEAM_MATES.get(f.id) ?? new Set<string>();
    for (const m of squad.fighters) mates.add(m.id);
    TEAM_MATES.set(f.id, mates);
  }
}
const total = (f: Fighter) => f.stats.reduce((n, s) => n + s, 0);
/** Six numbers out of 100 each. Further apart than this is not much of a fight. */
const FAIR = 70;

/**
 * Two people who would make a fight of it: near enough in strength, and never
 * from the same squad. Neither is somebody who was just on.
 */
export function dealFight(
  last: readonly Fighter[] = [],
  rng: () => number = Math.random,
): [Fighter, Fighter] {
  const deck = DECK.filter((f) => !last.some((l) => l.id === f.id));
  const a = deck[Math.floor(rng() * deck.length)];
  const others = deck.filter((f) => !TEAM_MATES.get(a.id)?.has(f.id));
  const near = others.filter((f) => Math.abs(total(f) - total(a)) <= FAIR);
  const from = near.length > 0 ? near : others;
  return [a, from[Math.floor(rng() * from.length)]];
}
