// The daily debate, worked out: who each number favours, and what to say back to
// somebody who has just picked a side.
import { PLAIN_TINT, SQUADS, TESTS, type Fighter, type Test } from '../clash/clash';
import { figureOf } from '../game/figures';
import type { CrowdSplit, MatchupSide } from '../home/matchupVote';
import type { MatchupHero } from '../matchup';
import type { HeroStats } from '../../types';
import { LAST, stands } from './stands';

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
  /** Their numbers, out of 100. */
  a: number;
  b: number;
  /** Who it goes to, or null when they are level. */
  to: MatchupSide | null;
}

/** The six tests, less any that one of the two has no number for. */
export const judge = (a: MatchupHero, b: MatchupHero): Round[] =>
  TESTS.flatMap((test) => {
    const [x, y] = [a[STAT[test]], b[STAT[test]]];
    if (x == null || y == null) return [];
    return [{ test, a: x, b: y, to: x > y ? 'a' : y > x ? 'b' : null }];
  });

export const winsFor = (rounds: Round[], side: MatchupSide): number =>
  rounds.filter((r) => r.to === side).length;

/** As much of somebody as it takes to draw them. */
export interface Drawable {
  id: string;
  name: string;
  image_url?: string | null;
  portrait_url?: string | null;
}

/** A debater, with everything needed to draw them. */
export const fighterOf = (hero: Drawable): Fighter => ({
  id: hero.id,
  name: hero.name,
  stats: [],
  ...(figureOf(hero.id) ?? { ar: null, tint: PLAIN_TINT }),
  art: hero.portrait_url ?? hero.image_url ?? null,
});

/** Somebody from the catalogue, as the stage wants them. */
export function contender({ id, name, image, biography, powerstats }: HeroStats): MatchupHero {
  const stat = (key: keyof HeroStats['powerstats']) => {
    const n = parseInt(powerstats[key], 10);
    // Nobody is rated nought: it means nobody has rated them.
    return n > 0 ? n : null;
  };
  return {
    id,
    name,
    image_url: image.url || null,
    portrait_url: image.portraitUrl ?? null,
    publisher: biography.publisher,
    intelligence: stat('intelligence'),
    strength: stat('strength'),
    speed: stat('speed'),
    durability: stat('durability'),
    power: stat('power'),
    combat: stat('combat'),
  };
}

/** The score, in a sentence. */
export function onPaper(names: Record<MatchupSide, string>, rounds: Round[]): string {
  const [a, b] = [winsFor(rounds, 'a'), winsFor(rounds, 'b')];
  if (rounds.length === 0) return '';
  if (a === b) return 'Dead level on paper.';
  return `${names[a > b ? 'a' : 'b']} takes ${Math.max(a, b)} of ${rounds.length} on paper.`;
}

/** Whoever takes more of them, or null when they are level. */
export function leader(rounds: Round[]): MatchupSide | null {
  const [a, b] = [winsFor(rounds, 'a'), winsFor(rounds, 'b')];
  return a > b ? 'a' : b > a ? 'b' : null;
}

/** How far ahead the left one is, this many rounds in: 1 is as far as it goes, and -1. */
export function leadAfter(rounds: Round[], played: number): number {
  const so = rounds.slice(0, played);
  return Math.max(-3, Math.min(3, winsFor(so, 'a') - winsFor(so, 'b'))) / 3;
}

/** Who won, and how that leaves whoever picked. */
export function debateWords(
  picked: MatchupSide,
  names: Record<MatchupSide, string>,
  rounds: Round[],
  crowd: CrowdSplit,
): { title: string; line: string } {
  const ahead = leader(rounds);
  const share = crowd.usingVotes
    ? `, like ${picked === 'a' ? crowd.pctA : crowd.pctB}% of voters`
    : '';
  if (rounds.length === 0) {
    return { title: `You’re with ${names[picked]}`, line: share && `You picked them${share}.` };
  }
  if (!ahead) {
    return {
      title: `${names[picked]}, on your vote`,
      line: `The numbers can’t split them, so you did${share}.`,
    };
  }
  const [most, least] = [winsFor(rounds, ahead), winsFor(rounds, ahead === 'a' ? 'b' : 'a')];
  const mine = ahead === picked ? 'You called it' : `You backed ${names[picked]}`;
  return {
    title: `${names[ahead]} wins`,
    line: `${most} ${most === 1 ? 'round' : 'rounds'} to ${least}. ${mine}${share}.`,
  };
}

/** Everybody who can be dealt: the squads' fighters, once each, who can stand on a stage. */
const DECK: Fighter[] = [
  ...new Map(SQUADS.flatMap((s) => s.fighters.map((f) => [f.id, f] as const))).values(),
].filter((f) => stands(f.id) && !LAST.has(f.id));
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
  last: readonly Pick<Fighter, 'id'>[] = [],
  rng: () => number = Math.random,
): [Fighter, Fighter] {
  const deck = DECK.filter((f) => !last.some((l) => l.id === f.id));
  const a = deck[Math.floor(rng() * deck.length)];
  const others = deck.filter((f) => !TEAM_MATES.get(a.id)?.has(f.id));
  const near = others.filter((f) => Math.abs(total(f) - total(a)) <= FAIR);
  const from = near.length > 0 ? near : others;
  return [a, from[Math.floor(rng() * from.length)]];
}
