// Who somebody fights, or stands with, the ones anybody would name first. The fight builder
// and the Arena ask the same question, so going from one to the other asks it once.
import { getHeroesByIds, getRelatedHeroes } from '../db/heroes';
import type { Hint } from '../matchmaker/builder';
import { rankCircle } from '../matchmaker/deck';

const HALF_HOUR = 1000 * 60 * 30;

export const circleQuery = (id: string, kind: Hint['kind']) => ({
  queryKey: ['matchmaker', kind, id],
  staleTime: HALF_HOUR,
  queryFn: async () => {
    // Plenty of them, because the likely ones are not always the famous ones.
    const [people, [about]] = await Promise.all([
      getRelatedHeroes(id, kind, { limit: 60 }),
      getHeroesByIds([id]),
    ]);
    return rankCircle(kind, about, people);
  },
});
