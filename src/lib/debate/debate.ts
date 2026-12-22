// The daily debate, worked out: who each number favours, and what to say back to
// somebody who has just picked a side.
import { SQUADS, TESTS, type Fighter, type Test } from '../clash/clash';
import { stickerOf } from '../game/stickers';
import type { CrowdSplit, MatchupSide } from '../home/matchupVote';
import type { MatchupHero } from '../matchup';
import type { HeroStats } from '../../types';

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

/** Somebody without a sticker is framed instead, at a trading card's shape. */
const FRAMED = { ar: 0.78, tint: '#24424f' };

/** A debater as the battle stage draws them. */
export function fighterOf(hero: MatchupHero): Fighter {
  const cut = stickerOf(hero.id);
  const base = { id: hero.id, name: hero.name, stats: [], ...(cut ?? FRAMED) };
  return cut ? base : { ...base, photo: hero.portrait_url ?? hero.image_url };
}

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

/** What the page says once a side has been picked. */
export function debateWords(
  picked: MatchupSide,
  names: Record<MatchupSide, string>,
  rounds: Round[],
  crowd: CrowdSplit,
): { title: string; line: string } {
  const [a, b] = [winsFor(rounds, 'a'), winsFor(rounds, 'b')];
  const ahead = a > b ? 'a' : b > a ? 'b' : null;
  const line = onPaper(names, rounds);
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
