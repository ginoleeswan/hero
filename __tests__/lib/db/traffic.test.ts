import { fetchTrafficOverview } from '../../../src/lib/db/traffic';

const mockRpc = jest.fn();
jest.mock('../../../src/lib/supabase', () => ({
  supabase: { rpc: (...a: unknown[]) => mockRpc(...a) },
}));

const overview = {
  authorized: true,
  rangeDays: 28,
  totals: { pageViews: 120, visitors: 40 },
  activeNow: 3,
  series: [{ day: '2026-06-23', views: 10, visitors: 5 }],
  topPages: [{ route: '/character/[id]', views: 60 }],
  topReferrers: [{ source: 'google.com', views: 12 }],
  devices: [{ label: 'desktop', views: 80 }],
};

describe('fetchTrafficOverview', () => {
  beforeEach(() => mockRpc.mockReset());

  it('passes the day window and returns the typed overview', async () => {
    mockRpc.mockResolvedValue({ data: overview, error: null });
    const r = await fetchTrafficOverview(28);
    expect(mockRpc).toHaveBeenCalledWith('admin_traffic_overview', { p_days: 28 });
    expect(r).not.toBeNull();
    expect(r!.totals.pageViews).toBe(120);
    expect(r!.activeNow).toBe(3);
    expect(r!.topPages[0].route).toBe('/character/[id]');
    expect((r as unknown as Record<string, unknown>).authorized).toBeUndefined();
  });

  it('carries the excluded-bot counts, defaulting to zero before they deploy', async () => {
    mockRpc.mockResolvedValue({
      data: { ...overview, bots: { views: 6516, sessions: 6179 } },
      error: null,
    });
    expect((await fetchTrafficOverview())!.bots).toEqual({ views: 6516, sessions: 6179 });
    mockRpc.mockResolvedValue({ data: overview, error: null });
    expect((await fetchTrafficOverview())!.bots).toEqual({ views: 0, sessions: 0 });
  });

  it('says who the visitors were, or null while the database cannot', async () => {
    mockRpc.mockResolvedValue({ data: overview, error: null });
    expect((await fetchTrafficOverview())!.who).toBeNull();
    const none = { people: 0, unsure: 0, you: 0, bots: 0 };
    const who = {
      members: 1,
      touched: 2,
      browsed: 3,
      unsure: 4,
      you: 5,
      tests: 6,
      bots: 7,
      today: { ...none, people: 2 },
      now: none,
      prevPeople: 4,
      touchSince: null,
    };
    mockRpc.mockResolvedValue({ data: { ...overview, who }, error: null });
    const r = (await fetchTrafficOverview())!.who!;
    // An account, a hand on the page, or several pages: each one is a person.
    expect(r.people).toBe(6);
    expect(r).toMatchObject({ unsure: 4, you: 5, bots: 7, tests: 6 });
    expect(r.today.people).toBe(2);
  });

  it('returns null for a non-admin caller', async () => {
    mockRpc.mockResolvedValue({ data: { authorized: false }, error: null });
    expect(await fetchTrafficOverview()).toBeNull();
  });

  it('throws on RPC error', async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: 'boom' } });
    await expect(fetchTrafficOverview()).rejects.toThrow('boom');
  });
});
