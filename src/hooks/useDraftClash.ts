// The two teams in a drafted battle's link, looked up and made playable.
import { useQuery } from '@tanstack/react-query';
import type { Squad } from '../lib/clash/clash';
import { draftSquad } from '../lib/clash/draft';
import { getDraftRoster } from '../lib/db/teams';

export function useDraftClash(
  aIds: string[],
  bIds: string[],
): { loading: boolean; squads: [Squad, Squad] | null } {
  const enabled = aIds.length > 0 && bIds.length > 0;
  const q = useQuery({
    queryKey: ['draftClash', aIds.join(','), bIds.join(',')],
    staleTime: 1000 * 60 * 30,
    enabled,
    queryFn: async (): Promise<[Squad, Squad] | null> => {
      const [a, b] = await Promise.all([getDraftRoster(aIds), getDraftRoster(bIds)]);
      return a.length && b.length ? [draftSquad(a), draftSquad(b)] : null;
    },
  });
  return { loading: enabled && q.isPending, squads: q.data ?? null };
}
