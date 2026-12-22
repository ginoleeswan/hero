// The two teams in a drafted battle's link, looked up and made playable.
import { useQuery } from '@tanstack/react-query';
import { SQUADS, type Squad } from '../lib/clash/clash';
import { draftSquad } from '../lib/clash/draft';
import { getDraftRoster } from '../lib/db/teams';
import { loadPackets } from '../lib/game/packets';

/** Everybody with a die-cut sticker, and the colour of their painting. */
async function cutOuts(): Promise<Map<string, string>> {
  const cut = new Map(SQUADS.flatMap((s) => s.fighters.map((f) => [f.id, f.tint] as const)));
  const packets = await loadPackets().catch(() => null);
  for (const h of packets?.heroes ?? []) cut.set(h.id, h.tint);
  return cut;
}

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
      const [a, b, cut] = await Promise.all([
        getDraftRoster(aIds),
        getDraftRoster(bIds),
        cutOuts(),
      ]);
      return a.length && b.length ? [draftSquad(a, cut), draftSquad(b, cut)] : null;
    },
  });
  return { loading: enabled && q.isPending, squads: q.data ?? null };
}
