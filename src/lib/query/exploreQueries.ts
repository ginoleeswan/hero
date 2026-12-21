import { useMemo } from 'react';
import { queryOptions, usePrefetchQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  assembleSpotlight,
  type Hero,
  type BrowseCover,
  type CategorySlug,
  type Rivalry,
} from '../db/heroes';
import { fetchExploreBundle, type ExploreBundle } from '../db/exploreBundle';
import { getUserFavouriteHeroes } from '../db/favourites';
import { getForYou } from '../db/forYou';
import {
  getTrendingForUser,
  synthesizeCampaignFromPool,
  type TrendingTitle,
  type WikiTrendingHero,
  type Campaign,
  type TrendingTitleCharacter,
} from '../db/trending';
import { getPulseCandidates } from '../db/pulse';
import {
  livePulseEvent,
  railEvents,
  rankPulse,
  trailerPicks,
  type PulseEvent,
} from '../home/pulse';
import { type NewComic } from '../db/comics';
import { type DebutIssue } from '../db/anniversaries';
import { getTodaysMatchupFromPool, type TodaysMatchup } from '../matchup';
import { loadDailyOpening, primeMatchupTally } from '../matchupOpening';
import { todayIso } from '../db/dailyDebate';
import { useRecentlyViewed } from '../../hooks/useRecentlyViewed';
import { BROWSE_PODS } from '../../components/home/CategoryPodGrid';
import { useAuth } from '../../hooks/useAuth';
import { exploreKeys } from './keys';
import type { FavouriteHero } from '../../types';

// Sample a generous spotlight from the bundled pools; each view slices to its
// own size (native 5, web sizes responsively). Keeping the larger sample here
// preserves web's rotation/variety without re-fetching.
const SPOTLIGHT_POOL = 10;

const BROWSE_SLUGS = BROWSE_PODS.map((p) => p.slug as CategorySlug);

// Long enough to be collected when a slow bundle lands, short enough that a
// later matchup refetch always re-reads the row.
const OPENING_STALE_MS = 60_000;

const matchupOpeningQuery = (date: string, onPair?: (heroAId: string, heroBId: string) => void) =>
  queryOptions({
    queryKey: exploreKeys.matchupOpening(date),
    queryFn: () => loadDailyOpening(date, onPair),
    staleTime: OPENING_STALE_MS,
  });

export interface ExploreData {
  /** True once the bundle has settled (success or terminal error) — both views
   *  gate their skeleton on this. */
  started: boolean;
  // Billboard, the canon (Hall of Fame), fresh arrivals, the featured rivalry, and
  // the browse-grid covers. The full category/editorial lists are gone — those
  // modules are now grid tiles or live on their own destination pages.
  spotlight: Hero[];
  iconic: Hero[];
  newlyAdded: Hero[];
  rivalries: Rivalry[];
  browseCovers: Record<string, BrowseCover>;
  // Right-now / trending.
  trendingOnScreen: TrendingTitle[];
  wikiTrending: WikiTrendingHero[];
  debutsThisMonth: DebutIssue[];
  onScreen: TrendingTitle[];
  comingSoon: TrendingTitle[];
  streaming: TrendingTitle[];
  campaigns: Campaign[];
  newComics: NewComic[];
  /** The Pulse rail: every timestamped event, ranked. Live events pinned first. */
  pulse: PulseEvent[];
  /** Name of the real-world event currently running, or null. Drives the band's
   *  live header. */
  liveEventName: string | null;
  /** `undefined` while loading, `null` when there's no matchup today. */
  matchup: TodaysMatchup | null | undefined;
  /** `null` while loading; a count once resolved. */
  heroCount: number | null;
  // Personalised (re-fetched when the signed-in user changes).
  trendingForUser: TrendingTitleCharacter[];
  recentlyViewed: FavouriteHero[];
  favourites: FavouriteHero[];
  /** Discovery: characters you HAVEN'T engaged with, from taste + graph. */
  forYou: FavouriteHero[];
}

// Stable empty-array identity for the field fallbacks below, so the memoised
// snapshot doesn't churn downstream `useMemo`/effect deps while loading.
const EMPTY: never[] = [];

/**
 * Platform-neutral data layer for the Explore/Home screen. Owns every catalogue,
 * editorial, trending, and personalised fetch and returns one flat snapshot.
 * Both `app/(tabs)/explore.tsx` (native, virtualised FlatList) and
 * `explore.web.tsx` (web grid) consume it; each keeps its own presentation.
 *
 * Every anonymous section arrives in ONE get_explore_bundle RPC round trip
 * (React Query cached, 5-min staleTime / 30-min gcTime — a remount paints
 * instantly from cache and revalidates in the background). This replaced a
 * ~15-request fan-out that intermittently exhausted the DB connection pool: the
 * synchronized burst of 500s hit whichever queries lost the race, and any
 * fetcher that swallowed its error cached partial rows as "success" for the
 * whole staleTime. One request can't race itself; a failure now fails the whole
 * bundle, so RQ keeps the last-good snapshot and retries with backoff.
 *
 * What stays outside the bundle: the Pulse candidates, the daily matchup's own
 * reads (pair, verdict, tally — started alongside the bundle, not after it) and
 * the personalised rows (keyed by userId; disabled when logged out).
 */
export function useExploreData(): ExploreData {
  const { user } = useAuth();
  const userId = user?.id;
  const client = useQueryClient();

  const bundle = useQuery({
    queryKey: exploreKeys.bundle,
    queryFn: () => fetchExploreBundle(BROWSE_SLUGS),
  });
  const b: ExploreBundle | undefined = bundle.data;

  // The one read not yet in the bundle. It replaced two (live events + recent
  // trailers) because the Pulse candidates already carry both, so the rail, the
  // header's live label and the auto-hero all agree on what today's news is
  // instead of asking separately and disagreeing. Degrades to [] on error — or on
  // an unapplied migration — leaving the band exactly as it was.
  const pulseQuery = useQuery({
    queryKey: exploreKeys.pulse,
    queryFn: () => getPulseCandidates(),
  });
  // Ranked once per payload, not per render, so the order is stable while the
  // snapshot lives. Recomputes when the query refetches.
  const ranked = useMemo(
    () => (pulseQuery.data ? rankPulse(pulseQuery.data) : EMPTY),
    [pulseQuery.data],
  );
  // Two views of one ranked list. The header's live label reads the full list;
  // the rail only gets what it can render as a card — see railEvents.
  const pulse = useMemo(() => railEvents(ranked), [ranked]);

  // Billboard: sample once per bundle payload (not per render), so the lineup
  // rotates on refetch but stays stable while the snapshot lives.
  const spotlight = useMemo(
    () =>
      b
        ? assembleSpotlight(
            b.trendingSpotlight,
            b.spotlightFamous,
            b.spotlightDiscovery,
            SPOTLIGHT_POOL,
          )
        : EMPTY,
    [b],
  );

  // "Right Now" band: manual editorial campaigns win; otherwise synthesize one
  // from the already-bundled trending buckets (on-screen leads, streaming
  // fallback). A title whose trailer dropped inside the window beats the random
  // popularity pick — the newsiest thing available, not the luckiest.
  const campaigns = useMemo(() => {
    if (!b) return EMPTY;
    if (b.campaigns.length > 0) return b.campaigns;
    const auto = synthesizeCampaignFromPool(
      [b.titleBuckets.on_screen, b.titleBuckets.streaming],
      trailerPicks(ranked),
    );
    return auto ? [auto] : EMPTY;
  }, [b, ranked]);

  // Daily matchup: the heroes come from the bundled iconic pool (first 24, same
  // as getTodaysMatchup's own pool). Which two, their verdict and the vote tally
  // are separate reads that need nothing from the bundle, so they start with it.
  // The tally is primed on this first load only; a refetch leaves the mounted
  // card's own tally alone.
  usePrefetchQuery(matchupOpeningQuery(todayIso(), primeMatchupTally));
  const iconic = b?.iconic ?? EMPTY;
  const matchup = useQuery({
    queryKey: exploreKeys.matchup,
    queryFn: async () =>
      getTodaysMatchupFromPool(
        iconic.slice(0, 24),
        await client.fetchQuery(matchupOpeningQuery(todayIso())),
      ),
    enabled: iconic.length >= 2,
  });

  // Personalised rows — keyed by userId so they refetch on account change and
  // never leak across accounts; disabled (→ empty) when logged out.
  // Shared with both search surfaces (one cache key) — opening the search
  // palette after the home page paints its rail with no round trip.
  const recentlyViewed = useRecentlyViewed(userId);
  const favourites = useQuery({
    queryKey: exploreKeys.favourites(userId ?? ''),
    queryFn: () => getUserFavouriteHeroes(userId!),
    enabled: !!userId,
  });
  const trendingForUser = useQuery({
    queryKey: exploreKeys.trendingForUser(userId ?? ''),
    queryFn: () => getTrendingForUser(userId!),
    enabled: !!userId,
  });
  const forYou = useQuery({
    queryKey: exploreKeys.forYou(userId ?? ''),
    queryFn: () => getForYou(),
    enabled: !!userId,
  });

  // `started` flips once the bundle settles — either it has data (fresh or
  // cached) or its retries were exhausted. Either way the skeleton clears; a
  // failed bundle just leaves the sections empty.
  const started = b !== undefined || bundle.isError;

  return useMemo<ExploreData>(
    () => ({
      started,
      spotlight,
      iconic,
      newlyAdded: b?.newlyAdded ?? EMPTY,
      rivalries: b?.rivalries ?? EMPTY,
      browseCovers: b?.browseCovers ?? {},
      trendingOnScreen: b?.trendingOnScreen ?? EMPTY,
      wikiTrending: b?.wikiTrending ?? EMPTY,
      debutsThisMonth: b?.debutsThisMonth ?? EMPTY,
      onScreen: b?.titleBuckets.on_screen ?? EMPTY,
      comingSoon: b?.titleBuckets.coming_soon ?? EMPTY,
      streaming: b?.titleBuckets.streaming ?? EMPTY,
      campaigns,
      newComics: b?.newComics ?? EMPTY,
      pulse,
      liveEventName: livePulseEvent(ranked)?.headline ?? null,
      matchup: matchup.isPending ? undefined : (matchup.data ?? null),
      heroCount: b?.heroCount ?? null,
      trendingForUser: userId ? (trendingForUser.data ?? EMPTY) : EMPTY,
      recentlyViewed,
      favourites: userId ? (favourites.data ?? EMPTY) : EMPTY,
      forYou: userId ? (forYou.data ?? EMPTY) : EMPTY,
    }),
    [
      started,
      spotlight,
      iconic,
      b,
      campaigns,
      pulse,
      ranked,
      matchup.isPending,
      matchup.data,
      userId,
      trendingForUser.data,
      recentlyViewed,
      favourites.data,
      forYou.data,
    ],
  );
}
