// Who somebody fights, or stands with, the ones anybody would name first. The fight builder
// and the Arena ask the same question, so going from one to the other asks it once.
import { getHeroesByIds, getRelatedHeroes } from '../db/heroes';
import type { RelationKind } from '../db/heroes/types';
import type { Hint } from '../matchmaker/builder';
import { rankCircle } from '../matchmaker/deck';

const HALF_HOUR = 1000 * 60 * 30;

export const circleQuery = (id: string, kind: Hint['kind']) => ({
  queryKey: ['matchmaker', kind, id],
  staleTime: HALF_HOUR,
  queryFn: async () => {
    // Plenty of them, because the likely ones are not always the famous ones.
    const ask = (of: RelationKind) => getRelatedHeroes(id, of, { limit: 60 });
    const [people, friends, [about]] = await Promise.all([
      ask(kind),
      // Whoever would fight beside them is a friend as often as somebody off the same team, and
      // each of them is only ever written down as the closer of the two.
      kind === 'teammate' ? ask('ally') : [],
      getHeroesByIds([id]),
    ]);
    const known = new Set(friends.map((h) => h.id));
    return rankCircle(kind, about, [...friends, ...people.filter((h) => !known.has(h.id))]);
  },
});
