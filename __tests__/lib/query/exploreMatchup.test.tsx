import type { ReactNode } from 'react';
import { renderHook, waitFor, act } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useExploreData } from '../../../src/lib/query/exploreQueries';

const mockBundle = jest.fn();
const mockDebate = jest.fn();
const mockVerdict = jest.fn();
const mockTally = jest.fn();

jest.mock('../../../src/lib/db/exploreBundle', () => ({
  fetchExploreBundle: () => mockBundle(),
}));
jest.mock('../../../src/lib/db/pulse', () => ({ getPulseCandidates: () => Promise.resolve([]) }));
jest.mock('../../../src/lib/db/dailyDebate', () => ({
  getDailyDebate: (...a: unknown[]) => mockDebate(...a),
  todayIso: () => '2026-07-12',
}));
jest.mock('../../../src/lib/db/verdicts', () => ({
  getCachedVerdict: (...a: unknown[]) => mockVerdict(...a),
}));
jest.mock('../../../src/lib/db/matchupVotes', () => ({
  getMatchupTallyV2: (...a: unknown[]) => mockTally(...a),
}));
jest.mock('../../../src/hooks/useAuth', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('../../../src/hooks/useRecentlyViewed', () => ({ useRecentlyViewed: () => [] }));
jest.mock('../../../src/components/home/CategoryPodGrid', () => ({ BROWSE_PODS: [] }));

const hero = (id: string) => ({ id, name: id, image_url: null, portrait_url: null });
const bundle = {
  spotlightFamous: [],
  spotlightDiscovery: [],
  trendingSpotlight: [],
  iconic: ['a', 'b', 'c'].map(hero),
  newlyAdded: [],
  rivalries: [],
  browseCovers: {},
  trendingOnScreen: [],
  wikiTrending: [],
  debutsThisMonth: [],
  titleBuckets: { on_screen: [], coming_soon: [], streaming: [] },
  campaigns: [],
  newComics: [],
  heroCount: 3,
};

describe('useExploreData — the daily matchup', () => {
  // Each of these used to wait for the one before it, all behind the bundle.
  it('reads the pair, verdict and tally while the bundle is still loading, once each', async () => {
    let deliver: (b: unknown) => void = () => {};
    mockBundle.mockReturnValue(new Promise((resolve) => (deliver = resolve)));
    mockDebate.mockResolvedValue({ heroAId: 'b', heroBId: 'c', hookText: null });
    mockVerdict.mockResolvedValue('Cached');
    mockTally.mockResolvedValue({ votesA: 0, votesB: 0, total: 0, myPick: null });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, unmount } = renderHook(() => useExploreData(), { wrapper });

    await waitFor(() => expect(mockVerdict).toHaveBeenCalledWith('b', 'c'));
    await waitFor(() => expect(mockTally).toHaveBeenCalled());
    expect(result.current.started).toBe(false);
    expect(result.current.matchup).toBeUndefined();

    await act(async () => deliver(bundle));
    await waitFor(() => expect(result.current.matchup).toBeTruthy());

    expect(result.current.matchup?.heroA.id).toBe('b');
    expect(result.current.matchup?.heroB.id).toBe('c');
    expect(result.current.matchup?.verdict).toBe('Cached');
    expect(mockDebate).toHaveBeenCalledTimes(1);
    expect(mockVerdict).toHaveBeenCalledTimes(1);
    expect(mockTally).toHaveBeenCalledTimes(1);
    unmount();
    client.clear();
  });
});
