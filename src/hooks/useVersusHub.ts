import { useQuery } from '@tanstack/react-query';
import { getTodaysMatchup, type TodaysMatchup } from '../lib/matchup';
import {
  getTopRivalries,
  getIconicHeroes,
  getMostFeared,
  type Rivalry,
  type Hero,
  type FearedVillain,
} from '../lib/db/heroes';
import { getDailyDebate, todayIso } from '../lib/db/dailyDebate';
import { getTakes } from '../lib/db/takes';
import { queryKeys } from '../lib/query/keys';

/**
 * Backing data for the Arena: today's debate, the rivalries rail, the villains
 * with the most enemies, and a pool of famous heroes to make match-ups from.
 * Each query caches independently; a failure hides its section, never the page.
 */
export function useVersusHub() {
  const matchupQ = useQuery<TodaysMatchup | null>({
    queryKey: ['versus', 'todaysMatchup'],
    queryFn: getTodaysMatchup,
    staleTime: 1000 * 60 * 60, // an hour — the pair is stable for the day
  });
  const matchup = matchupQ.data ?? null;

  // The server-curated hook line for today's pair. getTodaysMatchup already
  // resolved the pair itself (via getTodaysMatchupFromPool); this is a thin
  // extra read (primary-keyed) surfacing the editorial hook text alongside it.
  const debateHookQ = useQuery<string | null>({
    queryKey: ['versus', 'todaysDebateHook'],
    queryFn: async () => (await getDailyDebate(todayIso()))?.hookText ?? null,
    staleTime: 1000 * 60 * 60,
  });

  // Takes count for the "N takes — join the debate" link. Shares the compare
  // page's cache key (queryKeys.takes) so navigating there is instant.
  const takesQ = useQuery({
    queryKey: matchup
      ? queryKeys.takes(matchup.heroA.id, matchup.heroB.id)
      : (['heroes', 'takes', 'none'] as const),
    queryFn: () => getTakes(matchup!.heroA.id, matchup!.heroB.id),
    enabled: !!matchup,
    staleTime: 1000 * 60 * 5,
  });

  const rivalriesQ = useQuery<Rivalry[]>({
    queryKey: ['versus', 'topRivalries', 12],
    queryFn: () => getTopRivalries(12),
    staleTime: 1000 * 60 * 30,
  });

  const iconicQ = useQuery<Hero[]>({
    queryKey: ['versus', 'iconicPool', 24],
    queryFn: () => getIconicHeroes(24),
    staleTime: 1000 * 60 * 30,
  });

  const mostFearedQ = useQuery<FearedVillain[]>({
    queryKey: ['versus', 'mostFeared', 12],
    queryFn: () => getMostFeared(12),
    staleTime: 1000 * 60 * 30,
  });

  // The rails are revealed together once both of the queries they are made from
  // have landed, rather than popping in one at a time. The villains are not
  // waited for: they come last on the page, and theirs is the slow one.
  const feedSettled = !rivalriesQ.isPending && !iconicQ.isPending;

  return {
    matchup,
    hookText: debateHookQ.data ?? null,
    takesCount: takesQ.data?.length ?? 0,
    rivalries: rivalriesQ.data ?? [],
    iconicPool: iconicQ.data ?? [],
    loading: matchupQ.isPending,
    feedSettled,
    mostFeared: mostFearedQ.data ?? [],
  };
}
