import {
  NO_PUBLISHER,
  countUnbrandedHeroes,
  getCoverageGaps,
  listUnbrandedHeroes,
  publisherLabel,
  refreshCatalogMetrics,
} from '../../../src/lib/db/catalogHealth';

const mockRpc = jest.fn();
const mockSelect = jest.fn();
const mockFilter = jest.fn();
let mockResult: Record<string, unknown> = {};

jest.mock('../../../src/lib/supabase', () => ({
  supabase: {
    rpc: (...args: unknown[]) => mockRpc(...args),
    from: () => {
      const query: Record<string, unknown> = {
        then: (resolve: (value: unknown) => unknown) => Promise.resolve(mockResult).then(resolve),
      };
      for (const step of ['eq', 'or', 'order', 'limit', 'neq', 'not', 'is', 'range']) {
        query[step] = (...args: unknown[]) => {
          mockFilter(step, ...args);
          return query;
        };
      }
      query.select = (...args: unknown[]) => {
        mockSelect(...args);
        return query;
      };
      return query;
    },
  },
}));

beforeEach(() => {
  mockRpc.mockReset();
  mockSelect.mockReset();
  mockFilter.mockReset();
});

describe('refreshCatalogMetrics', () => {
  it('is true only when the database recomputed', async () => {
    mockRpc.mockResolvedValueOnce({ data: true, error: null });
    await expect(refreshCatalogMetrics('catalog', 60)).resolves.toBe(true);
    expect(mockRpc).toHaveBeenCalledWith('admin_refresh_metrics', {
      p_scope: 'catalog',
      p_max_age_seconds: 60,
    });
    mockRpc.mockResolvedValueOnce({ data: false, error: null });
    await expect(refreshCatalogMetrics()).resolves.toBe(false);
  });

  it('is false, not a throw, when the request fails', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockRpc.mockResolvedValue({ data: null, error: { message: 'timeout' } });
    await expect(refreshCatalogMetrics()).resolves.toBe(false);
    warn.mockRestore();
  });
});

describe('heroes that need a universe', () => {
  it('counts them from the index, without downloading any rows', async () => {
    mockResult = { count: 4312, error: null };
    await expect(countUnbrandedHeroes()).resolves.toBe(4312);
    expect(mockSelect).toHaveBeenCalledWith('issue_count', { count: 'exact', head: true });
  });

  it('lists them without the full biography', async () => {
    mockResult = { data: [], error: null };
    await listUnbrandedHeroes();
    expect(mockSelect.mock.calls[0][0]).not.toContain('description');
  });
});

describe('heroes with no publisher', () => {
  it('has a readable name', () => {
    expect(publisherLabel(NO_PUBLISHER)).toBe('No publisher');
    expect(publisherLabel('Marvel')).toBe('Marvel');
  });

  it('filters on the missing value, not on the text "(none)"', async () => {
    mockResult = { data: [], count: 0, error: null };
    await getCoverageGaps('portrait', { publisher: NO_PUBLISHER });
    expect(mockFilter).toHaveBeenCalledWith('is', 'publisher', null);
    expect(mockFilter).not.toHaveBeenCalledWith('eq', 'publisher', NO_PUBLISHER);
  });
});
