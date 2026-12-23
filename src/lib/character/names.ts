// Everything they are called, set the way a poster for a fight is: one line under another, and
// every one of them as big as fits from one side to the other.

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "the Bat-Man", "Bat-Man" and "Batman" are one name. */
const same = (s: string) =>
  s
    .toLowerCase()
    .replace(/^the\s+/, '')
    .replace(/[^\p{L}\p{N}]/gu, '');

/** Worth putting up: nothing the page has already called them, and nothing twice. */
export function calledOf(names: string[], known: (string | null | undefined)[]): string[] {
  const seen = new Set(known.map((k) => same(k ?? '')));
  // Two of them have been run together in places: "Erik the RedThe Master of Magnetism".
  const apart = names.flatMap((n) => n.split(/(?<=[a-z])(?=The [A-Z])/));
  return apart.flatMap((raw) => {
    const name = raw.replace(/\s+/g, ' ').trim();
    const parts = name.split(/\s*\/\s*/).map(same);
    const key = same(name);
    if (!key || seen.has(key) || parts.every((p) => seen.has(p))) return [];
    seen.add(key);
    return [capital(name)];
  });
}

export interface Line {
  names: string[];
  size: number;
}

/** Between two that are on the same line, in ems. */
export const BETWEEN = 0.66;

/** Any line that does not get to the other side is worse than all of them being different. */
const SHORT = 40;

/**
 * Where to go on to the next line, out of all the ways there are, so that every line gets to
 * the other side and none of them is much louder than the rest. They stay in order.
 */
export function lockup(
  names: string[],
  {
    width,
    measure,
    most,
    least,
  }: {
    width: number;
    /** How wide it is in ems. */
    measure: (name: string) => number;
    /** The biggest and the smallest that anything is. */
    most: number;
    least: number;
  },
): Line[] {
  const wide = names.map(measure);
  // Nearer the big end of it. It is a poster.
  const middle = least + (most - least) * 0.55;
  /** The best there is of the first so many, and how many of them are on the last line. */
  const best: { cost: number; last: number }[] = [{ cost: 0, last: 0 }];
  const sizes = (from: number, to: number) =>
    width / (wide.slice(from, to).reduce((a, b) => a + b, 0) + BETWEEN * (to - from - 1));
  for (let to = 1; to <= names.length; to++) {
    best[to] = { cost: Infinity, last: 1 };
    for (let from = to - 1; from >= 0; from--) {
      const size = sizes(from, to);
      // A long one on its own is as small as it has to be, and goes on to another line.
      if (size < least && to - from > 1) break;
      const short = size > most ? (size / most - 1) * SHORT + 1 : 0;
      const loud = ((Math.min(most, size) - middle) / middle) ** 2;
      const cost = best[from].cost + short + loud + 0.04;
      if (cost < best[to].cost) best[to] = { cost, last: to - from };
    }
  }
  const lines: Line[] = [];
  for (let to = names.length; to > 0; to -= best[to].last) {
    const from = to - best[to].last;
    const size = Math.floor(sizes(from, to) * 10) / 10;
    lines.unshift({ names: names.slice(from, to), size: Math.max(least, Math.min(most, size)) });
  }
  return lines;
}

/** As many lines as there is room for. The rest are for whoever asks. */
export function within(lines: Line[], room: number, leading: number): Line[] {
  let used = 0;
  const fit = lines.findIndex((l) => (used += l.size * leading) > room);
  return fit < 0 ? lines : lines.slice(0, Math.max(1, fit));
}
