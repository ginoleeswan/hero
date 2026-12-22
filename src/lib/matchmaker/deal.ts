// "Surprise me": who sits in every seat that is still open. Enemies across from
// allies, so what comes up is a fight somebody would want to see and not ten
// strangers. It asks for people through `Source`, so none of this knows where
// they come from, and a request that fails costs variety and never a seat.
import { otherSide, type Table } from './builder';
import type { Known } from './deck';
import type { PickedHero, Side } from './types';

export interface Source {
  /** The best known people there are, most famous first. */
  famous: () => Promise<Known[]>;
  /** Likeliest first. */
  related: (id: string, kind: 'enemy' | 'teammate') => Promise<PickedHero[]>;
  /** Shipped with the app, for when nothing can be fetched. */
  spare: PickedHero[];
  /** They can stand on the stage on their own two feet. */
  hasFigure: (id: string) => boolean;
  random: () => number;
}

/** How far down the list a captain is still somebody everybody knows. */
export const FAMOUS = 150;
/** How many of somebody's friends or enemies are ones you would think of. */
const OBVIOUS = 10;

export function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * The first `n` people out of these groups, each group shuffled and used up
 * before the next one is touched. Everybody chosen goes into `taken`.
 */
export function choose(
  n: number,
  groups: PickedHero[][],
  taken: Set<string>,
  random: () => number,
): PickedHero[] {
  const chosen: PickedHero[] = [];
  for (const group of groups) {
    for (const hero of shuffled(group, random)) {
      if (chosen.length >= n) return chosen;
      if (taken.has(hero.id)) continue;
      taken.add(hero.id);
      chosen.push(hero);
    }
  }
  return chosen;
}

export async function dealFight(
  table: Pick<Table, 'a' | 'b' | 'size'>,
  source: Source,
): Promise<Record<Side, PickedHero[]>> {
  const { random, hasFigure, spare } = source;
  const drawn = (heroes: PickedHero[]) => heroes.filter((h) => hasFigure(h.id));
  const ask = async (id: string, kind: 'enemy' | 'teammate'): Promise<PickedHero[][]> => {
    const people = await source.related(id, kind).then(drawn, () => []);
    return [people.slice(0, OBVIOUS), people.slice(OBVIOUS)];
  };

  const taken = new Set([...table.a, ...table.b].map((h) => h.id));
  const open = { a: table.size - table.a.length, b: table.size - table.b.length };
  const dealt: Record<Side, PickedHero[]> = { a: [], b: [] };
  if (open.a + open.b === 0) return dealt;

  const top = (await source.famous().catch((): Known[] => [])).slice(0, FAMOUS);
  const known = drawn(top);
  const villains = drawn(top.filter((h) => h.alignment === 'bad'));
  const spares = drawn(spare);

  // The captains first: everybody else is there because of them.
  for (const side of ['a', 'b'] as const) {
    if (table[side].length > 0) continue;
    const across = otherSide(side);
    const foe = table[across][0] ?? dealt[across][0];
    const groups = foe
      ? [...(await ask(foe.id, 'enemy')), side === 'b' ? villains : [], known, spares, spare]
      : [known, spares, spare];
    dealt[side] = choose(1, groups, taken, random);
  }
  const friends = await Promise.all(
    (['a', 'b'] as const).map((side) => {
      const captain = table[side][0] ?? dealt[side][0];
      const wanted = open[side] > dealt[side].length;
      return captain && wanted ? ask(captain.id, 'teammate') : [];
    }),
  );
  (['a', 'b'] as const).forEach((side, i) => {
    const more = open[side] - dealt[side].length;
    dealt[side].push(...choose(more, [...friends[i], known, spares, spare], taken, random));
  });
  return dealt;
}
