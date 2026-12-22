// What the command center is waiting for, in words.
//
// A page is several requests that land at different times. This reads which ones
// are still out, so the header can say "Loading traffic…" instead of leaving a
// half-filled page to be puzzled over.

/** Requests worth naming. Anything missing here (badge counts, pings, live
 *  polls of a single number) stays out of the header on purpose. */
const LABELS: Record<string, string> = {
  catalogHealth: 'catalog totals',
  coverageGaps: 'the backfill queue',
  distributions: 'distributions',
  unbrandedHeroes: 'characters without a universe',
  sourceCoverage: 'source totals',
  dataQuality: 'integrity checks',
  duplicateGroups: 'possible duplicates',
  enrichmentRuns: 'run history',
  enrichmentProgress: 'build progress',
  ambiguousHeroes: 'characters to review',
  cronStatus: 'scheduled jobs',
  statsPending: 'the powerstats queue',
  portraitsPending: 'the portraits queue',
  recentlyEnriched: 'recently built',
  geminiSpend: 'AI spend',
  recentlyAdded: 'recently added',
  'admin-events-health': 'signals',
  reportsQueue: 'reports',
  reviewQueue: 'suggestions',
  comicvineReview: 'collisions',
  trafficOverview: 'traffic',
  communityOverview: 'members',
  audienceBreakdown: 'visitors',
  audienceSessions: 'sessions',
  activityHistory: 'activity',
  clientErrorOverview: 'errors',
  socialPosts: 'posts',
  socialPostResults: 'post results',
  socialChannelStats: 'channel stats',
  debateSchedule: 'the next debates',
  adSpend: 'ad spend',
  campaigns: 'campaigns',
};

export interface QuerySnapshot {
  key: string;
  hasData: boolean;
  fetching: boolean;
  failed: boolean;
  /** When its data last arrived, in ms. */
  updatedAt: number;
}

export interface LoadStatus {
  state: 'loading' | 'failed' | 'updating' | 'ready';
  text: string;
}

const unique = (names: string[]) => [...new Set(names)];

/** "traffic", "traffic and members", "traffic, members and 3 more". */
export function nameList(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`;
}

export function describeLoad(queries: QuerySnapshot[]): LoadStatus {
  // Newest first: the screen asks for its badge counts before a page asks for
  // its own data, and the page is what you are looking at.
  const known = queries.filter((q) => q.key in LABELS).reverse();
  const names = (qs: QuerySnapshot[]) => unique(qs.map((q) => LABELS[q.key]));

  const loading = names(known.filter((q) => q.fetching && !q.hasData));
  if (loading.length > 0) return { state: 'loading', text: `Loading ${nameList(loading)}…` };

  const failed = names(known.filter((q) => q.failed && !q.hasData));
  if (failed.length > 0) return { state: 'failed', text: `Couldn’t load ${nameList(failed)}` };

  if (known.some((q) => q.fetching)) return { state: 'updating', text: 'Updating…' };

  // The oldest figure on screen, so the time never claims more than it should.
  const times = known.filter((q) => q.hasData).map((q) => q.updatedAt);
  if (times.length === 0) return { state: 'ready', text: '' };
  const at = new Date(Math.min(...times));
  const clock = at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return { state: 'ready', text: `Updated ${clock}` };
}
