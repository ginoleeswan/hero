// Which family to go to next, and which of them go together.
interface Listed {
  slug: string;
  universe: string;
  memberCount: number;
}

/** From the same world first, and of those whichever there is the most to see of. */
export function familiesNear<T extends Listed>(
  { slug, universe }: { slug: string; universe: string },
  all: T[],
  pictured: (slug: string) => number,
): T[] {
  return all
    .filter((h) => h.slug !== slug && pictured(h.slug) > 1)
    .sort(
      (a, b) =>
        +(b.universe === universe) - +(a.universe === universe) ||
        Math.min(3, pictured(b.slug)) - Math.min(3, pictured(a.slug)) ||
        b.memberCount - a.memberCount,
    );
}

export interface World<T> {
  universe: string;
  /** Whichever is shown the most of, then the rest there is a picture of, then the others. */
  lead: T;
  rest: T[];
  named: T[];
}

/** Each world with its families, whichever has the most of them first. */
export function worldsOf<T extends Listed>(
  all: T[],
  pictured: (slug: string) => number,
): World<T>[] {
  const by = new Map<string, T[]>();
  for (const h of all) by.set(h.universe, [...(by.get(h.universe) ?? []), h]);
  return [...by]
    .map(([universe, some]) => {
      const order = [...some].sort((a, b) => Math.min(5, pictured(b.slug)) - Math.min(5, pictured(a.slug)) || b.memberCount - a.memberCount); // prettier-ignore
      const seen = order.filter((h) => pictured(h.slug) > 0);
      return {
        universe,
        lead: seen[0] ?? order[0],
        rest: seen.slice(1),
        named: order.filter((h) => pictured(h.slug) === 0 && h !== (seen[0] ?? order[0])),
      };
    })
    .sort((a, b) => b.rest.length + b.named.length - a.rest.length - a.named.length);
}

export interface Laid<T> {
  /** The big ones, next to each other. */
  bigs: T[];
  /** Two rows of two, next to the one big one. */
  beside: T[];
  /** The rest, four to a row, or two of them on a phone. */
  cells: T[];
  /** As wide as the page, under all of the others. */
  last: T | null;
}

/** So that nobody is on their own at the end of a row, with nothing next to them. */
export function layOut<T>(some: T[], names: boolean, wide: boolean): Laid<T> {
  const n = some.length;
  const none = { bigs: [], beside: [], cells: [], last: null };
  if (!wide) {
    const odd = n > 2 && (n - 1 + +names) % 2 === 1;
    return { ...none, bigs: some.slice(0, 1), cells: some.slice(1, odd ? -1 : undefined), last: odd ? some[n - 1] : null }; // prettier-ignore
  }
  if (n < 3) return { ...none, bigs: some };
  if (n < 5) return { ...none, cells: some };
  if ((n - 5 + +names) % 4 === 1) return { ...none, bigs: some.slice(0, 2), cells: some.slice(2) };
  return { ...none, bigs: some.slice(0, 1), beside: some.slice(1, 5), cells: some.slice(5) };
}
