// Which of the things announced comes first. It was whatever the studios had put up the most
// clips of, and that was a film with nobody in it who has a page here. People come to a page
// about D23 for the Avengers.
import type { AnnouncementGroup, EventSurge, EventTrailer } from '../db/events.dossier';

const weight = (g: AnnouncementGroup, moved: ReadonlySet<string>): number =>
  Math.min(g.clips, 3) * 3 +
  Math.min(g.castCount, 9) * 0.7 +
  (g.cast.some((p) => moved.has(p.heroId)) ? 3 : 0) +
  // Something new to see, and not a band playing the music from it.
  (/\b(trailer|teaser|first look|special look|reveal)\b/i.test(g.caption) ? 5 : 0);

export function leading(groups: readonly AnnouncementGroup[], surges: readonly EventSurge[]) {
  const moved = new Set(surges.map((s) => s.heroId));
  return groups
    .map((g, i) => ({ g, i, w: weight(g, moved) }))
    .sort((a, b) => b.w - a.w || a.i - b.i)
    .map(({ g }) => g);
}

/** The trailers that week for anything that has not been shown already. */
export const others = (trailers: readonly EventTrailer[], groups: readonly AnnouncementGroup[]) => {
  const shown = new Set(groups.map((g) => g.titleId));
  return trailers.filter((t) => !shown.has(t.titleId) && t.posterUrl !== null);
};

/**
 * A few fights there could be between them, the best known two first. Nobody is in one again
 * until everybody has had a turn, so that it is not the same face three times over.
 */
export function fightsOf<T extends { id: string; fame: number }>(
  who: readonly T[],
  can: (a: T, b: T) => boolean = () => true,
  most = 3,
): [T, T][] {
  // prettier-ignore
  const best = [...who].sort((a, b) => b.fame - a.fame).slice(0, 7);
  const left = best.flatMap((a, i) =>
    best
      .slice(i + 1)
      .filter((b) => can(a, b))
      .map((b): [T, T] => [a, b]),
  );
  const turns = new Map<string, number>();
  const had = ([a, b]: [T, T]) => (turns.get(a.id) ?? 0) + (turns.get(b.id) ?? 0);
  const out: [T, T][] = [];
  while (out.length < most && left.length > 0) {
    const [next] = left
      .map((p, i) => ({ p, i }))
      .sort((x, y) => had(x.p) - had(y.p) || y.p[0].fame + y.p[1].fame - x.p[0].fame - x.p[1].fame);
    left.splice(next.i, 1);
    next.p.forEach(({ id }) => turns.set(id, (turns.get(id) ?? 0) + 1));
    out.push(next.p);
  }
  return out;
}
