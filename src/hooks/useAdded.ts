// Who somebody has added something to, with their pictures. A contribution only has a
// name and an id.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { MyContribution } from '../lib/db/contributions';
import { getHeroesByIds } from '../lib/db/heroes';
import { groupAdded, type AddedGroup } from '../lib/profile/added';
import type { Star } from '../lib/profile/star';
import { queryKeys } from '../lib/query/keys';

export interface AddedPart extends Omit<AddedGroup, 'heroes'> {
  heroes: Star[];
}

/** More than anybody has, and few enough for one address. */
const MOST = 150;

/** Nobody until their pictures are known, or they would each be two letters first. */
export function useAdded(contributions: MyContribution[]): AddedPart[] {
  const groups = useMemo(() => groupAdded(contributions), [contributions]);
  const ids = useMemo(
    () => [...new Set(contributions.map((c) => c.hero_id))].slice(0, MOST).sort(),
    [contributions],
  );
  const { data, isPending } = useQuery({
    queryKey: queryKeys.addedTo(ids),
    enabled: ids.length > 0,
    queryFn: () => getHeroesByIds(ids),
  });
  return useMemo(() => {
    if (isPending) return [];
    const found = new Map(data?.map((h) => [h.id, h]));
    return groups.map((g) => ({ ...g, heroes: g.heroes.map((h) => ({ ...found.get(h.id), ...h })) })); // prettier-ignore
  }, [groups, data, isPending]);
}
