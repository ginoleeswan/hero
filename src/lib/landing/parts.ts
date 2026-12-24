// Which part of the story they are at. What a part says is not wound on by the scroll: it comes
// and goes by the clock when they get to it, so that however fast somebody is going, wherever
// they stop there are words, and all of them. Pure: see components/landing/Scrub.

/** The part that starts last of all that have, by this far in. */
export const partAt = (starts: number[], at: number): number =>
  Math.max(0, starts.filter((start) => start <= at).length - 1);

export interface Parts {
  now: () => number;
  /** Which of them have the top of the screen in them. At the join of two, it is the later one. */
  see: (part: number, there: boolean) => void;
  watch: (then: () => void) => () => void;
}

export function partsOf(): Parts {
  const there = new Set<number>();
  const all = new Set<() => void>();
  let now = 0;
  return {
    now: () => now,
    see: (part, is) => {
      if (is) there.add(part);
      else there.delete(part);
      // Between one telling and the next there can be none of them.
      const next = there.size > 0 ? Math.max(...there) : now;
      if (next === now) return;
      now = next;
      all.forEach((then) => then());
    },
    watch: (then) => {
      all.add(then);
      return () => void all.delete(then);
    },
  };
}
