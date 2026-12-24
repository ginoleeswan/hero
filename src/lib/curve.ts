// From one place to the next and the one after that, without a corner anywhere on the way: what
// everything on the site that has more than one place to go is moved by, whether it is how far
// somebody has scrolled that moves it or a clock.

export interface Run {
  /** When it is where. */
  at: number[];
  values: number[];
  /** Whether it was on its way before the first of them, or goes on after the last. */
  comes?: boolean;
  goes?: boolean;
}

/**
 * How fast it is going at every point, so that the curves either side of a point meet at the same
 * speed. It never goes past where it is going and comes back (Fritsch and Butland's slopes): it
 * is still wherever it turns round, and at either end unless there is more of it than this.
 */
export function speedsOf({ at, values, comes = false, goes = false }: Run): number[] {
  const last = at.length - 1;
  const long = at.slice(1).map((t, i) => t - at[i]);
  const rate = long.map((h, i) => (h > 0 ? (values[i + 1] - values[i]) / h : 0));
  return at.map((_, i) => {
    if (i === 0) return comes ? (rate[0] ?? 0) : 0;
    if (i === last) return goes ? rate[last - 1] : 0;
    const [a, b, ha, hb] = [rate[i - 1], rate[i], long[i - 1], long[i]];
    if (a * b <= 0) return 0;
    return (3 * (ha + hb)) / ((2 * hb + ha) / a + (hb + 2 * ha) / b);
  });
}

/**
 * How much of the way it has gone by t, both from 0 to 1. `out` and `home` are how fast it leaves
 * and gets there, where 1 is as fast as it goes on average.
 */
export const gone = (t: number, out: number, home: number): number =>
  t * t * (3 - 2 * t) + out * t * (1 - t) ** 2 - home * t * t * (1 - t);
