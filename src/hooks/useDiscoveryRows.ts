import { useMemo } from 'react';
import { useVersusHub } from './useVersusHub';
import { buildDreamMatches, buildGoliathMatches, type Matchup } from '../lib/discovery';

/** The Battle Discovery feed's rows, derived from data the hub already fetches
 *  (rivalries + iconic pool). Each list degrades to [].
 *  `settled` = every source has resolved — gate the whole feed on it so the
 *  sections reveal as one snapshot instead of popping in one at a time. */
export function useDiscoveryRows(): {
  rivalries: Matchup[];
  dream: Matchup[];
  goliath: Matchup[];
  settled: boolean;
} {
  const { rivalries, iconicPool, feedSettled } = useVersusHub();

  return useMemo(() => {
    const seen = new Set<string>();
    return {
      rivalries: unseen(
        rivalries.map((r) => ({ a: r.a, b: r.b })),
        seen,
      ),
      dream: unseen(buildDreamMatches(iconicPool, 12), seen),
      goliath: unseen(buildGoliathMatches(iconicPool, 12), seen),
      settled: feedSettled,
    };
  }, [rivalries, iconicPool, feedSettled]);
}

/** Every pair once on the page, whichever way round it is and whichever row had it first. */
function unseen<T extends { a: { id: string }; b: { id: string } }>(
  list: T[],
  seen: Set<string>,
): T[] {
  return list.filter((m) => {
    const key = [m.a.id, m.b.id].sort().join(' ');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
