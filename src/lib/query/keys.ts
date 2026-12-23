import type { CategorySlug, CategoryPublisher } from '../db/heroes';
import type { CategoryFilters } from '../db/categoryFilters';

// Single source of truth for cache keys. All keys live under the 'heroes' root
// so the whole domain can be invalidated at once, and so findCachedHero can scan
// every category list with the ['heroes','category'] prefix.
export const queryKeys = {
  root: ['heroes'] as const,
  categoryPage: (slug: CategorySlug, filters: CategoryFilters) =>
    ['heroes', 'category', slug, filters] as const,
  featured: (slug: CategorySlug, publisher: CategoryPublisher) =>
    ['heroes', 'featured', slug, publisher] as const,
  heroDetail: (id: string) => ['heroes', 'detail', id] as const,
  /** The watched-event editions this character was being read about during.
   *  Under the heroes root rather than an events one: it is a fact about the
   *  character, cached and invalidated with the rest of their page. */
  heroEventMoments: (id: string) => ['heroes', 'eventMoments', id] as const,
  /** Long-form biography HTML — its own key so the heavy payload is fetched
   *  once, by /biography/[id], and never as part of the hero row. */
  heroBiography: (id: string) => ['heroes', 'biography', id] as const,
  heroChapters: (id: string) => ['heroes', 'chapters', id] as const,
  powerPercentile: (total: number) => ['heroes', 'percentile', total] as const,
  heroesByNames: (names: string) => ['heroes', 'byNames', names] as const,
  search: (query: string, publisher: string, alignment: string) =>
    ['heroes', 'search', query, publisher, alignment] as const,
  verdict: (heroId: string, opponentId: string) =>
    ['heroes', 'verdict', heroId, opponentId] as const,
  takes: (a: string, b: string) => ['heroes', 'takes', a <= b ? a : b, a <= b ? b : a] as const,
  // Character detail-screen secondary reads (see heroDetailQueries).
  heroFamily: (id: string) => ['heroes', 'family', id] as const,
  heroNarrative: (id: string) => ['heroes', 'narrative', id] as const,
  heroTitles: (id: string) => ['heroes', 'titles', id] as const,
  heroPortrayals: (id: string) => ['heroes', 'portrayals', id] as const,
  heroLinks: (id: string) => ['heroes', 'links', id] as const,
  heroIssues: (id: string) => ['heroes', 'issues', id] as const,
  heroStats: (id: string) => ['heroes', 'stats', id] as const,
  heroRoster: (limit: number) => ['heroes', 'roster', limit] as const,
  pickRelations: (id: string) => ['heroes', 'pickRelations', id] as const,
  powerRange: (lo: number, hi: number, excludeId: string) =>
    ['heroes', 'powerRange', lo, hi, excludeId] as const,
  // Boolean admin flag only — NOT the profile object. Kept on its own key so a
  // future object-shaped profile query can't collide with it (that shape clash
  // once bounced the admin out of catalog-health).
  isAdmin: (userId: string) => ['profile', userId, 'isAdmin'] as const,
  /** The whole profile snapshot (favourites + battle + contributions + taste +
   *  takes) under ONE key — the sections are fetched together and applied
   *  together on purpose. See useProfileData. */
  profileData: (userId: string) => ['profile', userId, 'data'] as const,
  addedTo: (ids: string[]) => ['profile', 'added', ids] as const,
  team: (id: string) => ['teams', 'detail', id] as const,
  issue: (id: string) => ['comics', 'issue', id] as const,
  newComics: (limit: number) => ['comics', 'new', limit] as const,
};

// Explore/Home keys, under an 'explore' root so the whole home surface can be
// invalidated together. Personalised rows are keyed by userId so they refetch
// (and don't leak across accounts) when the signed-in user changes.
export const exploreKeys = {
  root: ['explore'] as const,
  /** Every anonymous section in one get_explore_bundle RPC round trip. */
  bundle: ['explore', 'bundle'] as const,
  matchup: ['explore', 'matchup'] as const,
  /** Today's curated pair + cached verdict, read alongside the bundle. Under
   *  'matchup' so it is never persisted and is invalidated with it. */
  matchupOpening: (date: string) => ['explore', 'matchup', 'opening', date] as const,
  /** Pulse candidates — live events, trailer drops and new issues in one read. */
  pulse: ['explore', 'pulse'] as const,
  debateYesterday: ['explore', 'debateYesterday'] as const,
  favourites: (userId: string) => ['explore', 'favourites', userId] as const,
  trendingForUser: (userId: string) => ['explore', 'trendingForUser', userId] as const,
  forYou: (userId: string) => ['explore', 'forYou', userId] as const,
};

// Recently-viewed characters. Its own root (not under 'explore') because three
// surfaces read the same rows — the home rail, the /search landing and the
// desktop search palette — so whichever loads first warms the other two, and a
// view can invalidate all of them at once.
export const viewHistoryKeys = {
  root: ['viewHistory'] as const,
  recent: (userId: string) => ['viewHistory', 'recent', userId] as const,
};

// Title (film/TV/game) detail-screen keys, under a 'titles' root so the whole
// domain can be invalidated together and findCachedTitle can scan the rec lists.
export const titleKeys = {
  root: ['titles'] as const,
  detail: (id: string) => ['titles', 'detail', id] as const,
  heroes: (id: string) => ['titles', 'heroes', id] as const,
  recs: (id: string) => ['titles', 'recs', id] as const,
  collection: (id: string) => ['titles', 'collection', id] as const,
  with: (heroId: string) => ['titles', 'with', heroId] as const,
};
