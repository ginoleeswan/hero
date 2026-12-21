import { EMPTY_STATS, recordStats, winPct } from '../../../src/lib/game/stats';

describe('recordStats', () => {
  it('tallies a win into the distribution and is idempotent per day', () => {
    const a = recordStats(EMPTY_STATS, '2026-06-19', true, 2, 4);
    expect(a.played).toBe(1);
    expect(a.wins).toBe(1);
    expect(a.dist[2]).toBe(1);
    // re-recording the same day is a no-op
    expect(recordStats(a, '2026-06-19', true, 2, 4)).toBe(a);
  });

  it('counts a loss as played-but-not-won', () => {
    const a = recordStats(EMPTY_STATS, '2026-06-19', false, 4, 4);
    const b = recordStats(a, '2026-06-20', true, 1, 4);
    expect(b.played).toBe(2);
    expect(b.wins).toBe(1);
    expect(b.dist[1]).toBe(1);
    expect(winPct(b)).toBe(50);
  });
});
