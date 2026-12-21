import {
  dropPrimedTally,
  loadDailyOpening,
  primeMatchupTally,
  takePrimedTally,
} from '../../src/lib/matchupOpening';

const mockGetDailyDebate = jest.fn();
const mockGetCachedVerdict = jest.fn();
const mockGetMatchupTallyV2 = jest.fn();

jest.mock('../../src/lib/db/dailyDebate', () => ({
  getDailyDebate: (...a: unknown[]) => mockGetDailyDebate(...a),
}));
jest.mock('../../src/lib/db/verdicts', () => ({
  getCachedVerdict: (...a: unknown[]) => mockGetCachedVerdict(...a),
}));
jest.mock('../../src/lib/db/matchupVotes', () => ({
  getMatchupTallyV2: (...a: unknown[]) => mockGetMatchupTallyV2(...a),
}));
jest.mock('../../src/lib/voterKey', () => ({ getVoterKey: () => Promise.resolve('vk_test') }));

const TALLY = { votesA: 3, votesB: 1, total: 4, myPick: null };
const DEBATE = { heroAId: 'a', heroBId: 'b', hookText: null };

beforeEach(() => {
  jest.clearAllMocks();
  mockGetCachedVerdict.mockResolvedValue('Cached');
  mockGetMatchupTallyV2.mockResolvedValue(TALLY);
});

describe('loadDailyOpening', () => {
  it('returns the pair with its cached verdict', async () => {
    mockGetDailyDebate.mockResolvedValue(DEBATE);
    expect(await loadDailyOpening('2026-07-12')).toEqual({ debate: DEBATE, verdict: 'Cached' });
    expect(mockGetDailyDebate).toHaveBeenCalledWith('2026-07-12');
    expect(mockGetCachedVerdict).toHaveBeenCalledWith('a', 'b');
  });

  it('reports the pair without waiting for the verdict', async () => {
    mockGetDailyDebate.mockResolvedValue(DEBATE);
    mockGetCachedVerdict.mockReturnValue(new Promise(() => {}));
    const paired = new Promise((resolve) => {
      void loadDailyOpening('2026-07-12', (a, b) => resolve([a, b]));
    });
    expect(await paired).toEqual(['a', 'b']);
  });

  it('reads no verdict and reports no pair when there is no curated row', async () => {
    mockGetDailyDebate.mockResolvedValue(null);
    const onPair = jest.fn();
    expect(await loadDailyOpening('2026-07-12', onPair)).toEqual({ debate: null, verdict: null });
    expect(onPair).not.toHaveBeenCalled();
    expect(mockGetCachedVerdict).not.toHaveBeenCalled();
  });
});

describe('primed tallies', () => {
  it('is collected once, then read the ordinary way', async () => {
    primeMatchupTally('a', 'b');
    expect(await takePrimedTally('a', 'b')).toEqual(TALLY);
    expect(mockGetMatchupTallyV2).toHaveBeenCalledWith('a', 'b', 'vk_test');
    expect(takePrimedTally('a', 'b')).toBeNull();
  });

  // The tally is relative to display order, so a swapped pair must not match.
  it('does not answer for the reversed pair', () => {
    primeMatchupTally('a', 'b');
    expect(takePrimedTally('b', 'a')).toBeNull();
    dropPrimedTally('a', 'b');
  });

  it('expires rather than showing an old count as current', () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    primeMatchupTally('a', 'b');
    now.mockReturnValue(1_000_000 + 30_001);
    expect(takePrimedTally('a', 'b')).toBeNull();
    now.mockRestore();
  });

  it('is dropped by a vote, whichever way round the pair is given', () => {
    primeMatchupTally('a', 'b');
    dropPrimedTally('b', 'a');
    expect(takePrimedTally('a', 'b')).toBeNull();
  });
});
