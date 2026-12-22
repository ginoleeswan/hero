// The fights on the landing page: ones people have been having for years, in order. Their
// numbers come with the team battles, so there is nothing to wait for.
import { SQUADS, type Fighter } from '../clash/clash';
import { figureOf } from '../game/figures';
import type { MatchupHero } from '../matchup';

const PAIRS: readonly (readonly [string, string])[] = [
  ['69', '370'], // Batman, Joker
  ['659', '332'], // Thor, Hulk
  ['720', '309'], // Wonder Woman, Harley Quinn
  ['638', '423'], // Storm, Magneto
  ['418', '208'], // Luke Skywalker, Darth Vader
  ['620', '687'], // Spider-Man, Venom
];

const KNOWN = new Map(SQUADS.flatMap((s) => s.fighters.map((f) => [f.id, f] as const)));

/** Somebody from the team battles, as the fight stage wants them. */
const contender = ({ id, name, art, stats }: Fighter): MatchupHero => {
  const [strength, speed, intelligence, durability, power, combat] = stats;
  return {
    id,
    name,
    image_url: null,
    portrait_url: art,
    publisher: null,
    strength,
    speed,
    intelligence,
    durability,
    power,
    combat,
  };
};

export const LANDING_FIGHTS: [MatchupHero, MatchupHero][] = PAIRS.flatMap(([a, b]) => {
  const [x, y] = [KNOWN.get(a), KNOWN.get(b)];
  return x && y ? [[contender(x), contender(y)] as [MatchupHero, MatchupHero]] : [];
});

const total = ({ stats }: Fighter) => stats.reduce((sum, n) => sum + n, 0);
const FAMOUS = PAIRS.flat().flatMap((id) => KNOWN.get(id) ?? []);

/**
 * Theirs: against one of their enemies if the numbers of one are here, and otherwise against
 * whoever here is nearest to them in all. Only people who are cut out, since a painting
 * beside somebody standing in the light has edges.
 */
export function fightOf(id: string, against: string[]): [MatchupHero, MatchupHero] | null {
  const me = KNOWN.get(id);
  if (!me || !figureOf(id)) return null;
  const far = (who: Fighter) => Math.abs(total(who) - total(me));
  const them =
    against.flatMap((foe) => KNOWN.get(foe) ?? []).find((foe) => figureOf(foe.id)) ??
    FAMOUS.filter((who) => who.id !== id && figureOf(who.id)).sort((a, b) => far(a) - far(b))[0];
  return them ? [contender(me), contender(them)] : null;
}
