import { idlePrefetchTopUniverses, prefetchUniverse } from '../../../src/lib/query/prefetchBrowse';
import { queryClient } from '../../../src/lib/query/queryClient';

const mockUniversePage = jest.fn();
jest.mock('../../../src/lib/db/heroes/categories', () => ({
  getCategoryPage: jest.fn(),
  getUniversePage: (...a: unknown[]) => mockUniversePage(...a),
}));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockUniversePage.mockResolvedValue({ heroes: [], total: 0 });
});
afterEach(() => {
  queryClient.clear();
  jest.useRealTimers();
});

describe('universe prefetch', () => {
  // A speculative read must not make the database count thousands of rows.
  it('asks for the planner total when warming the flagships at idle', () => {
    idlePrefetchTopUniverses();
    jest.runOnlyPendingTimers();
    expect(mockUniversePage).toHaveBeenCalledTimes(2);
    for (const [, options] of mockUniversePage.mock.calls) {
      expect(options).toMatchObject({ page: 0, withCount: true, countMode: 'planned' });
    }
  });

  // Pressing any publisher includes small ones, where a planner guess is wrong.
  it('keeps the exact-when-small count for a publisher being opened', () => {
    prefetchUniverse('image');
    expect(mockUniversePage.mock.calls[0][1]).toMatchObject({ countMode: 'estimated' });
  });
});
