// A picture of a team: some of whoever is in it in one row, all looking the same way, each a
// little behind the last. Nobody is in front of anybody's face like that, and where a painting
// stopped at the back of a head there is somebody standing in front of it.
import { stand, topOf, whole, type Standing } from '../debate/stand';
import { stands } from '../debate/stands';
import type { TeamFaces } from '../db/teams';

export interface Lineup extends Pick<TeamFaces, 'id' | 'name' | 'members'> {
  /** The one in front first. */
  people: TeamFaces['people'];
}

const MOST = 4;
/** One person is not a picture of a team. */
const LEAST = 2;

/**
 * The teams there can be a picture of, and the names of the rest. Whoever the page is about is
 * in all of them, and is not in the pictures; nobody else is in two if there is anybody to
 * take their place.
 */
export function lineupsOf(teams: TeamFaces[], about: string): Lineup[] {
  const used = new Map<string, number>();
  return teams.flatMap(({ people, ...team }) => {
    const all = people.filter((p) => p.id !== about && stands(p.id) && whole(p.id));
    if (all.length < LEAST) return [];
    const fresh = [...all].sort((a, b) => (used.get(a.id) ?? 0) - (used.get(b.id) ?? 0));
    const chosen = new Set(fresh.slice(0, MOST).map((p) => p.id));
    chosen.forEach((id) => used.set(id, (used.get(id) ?? 0) + 1));
    return [{ ...team, people: all.filter((p) => chosen.has(p.id)) }];
  });
}

export interface Placed {
  id: string;
  spot: Standing;
  /** How far down their eyes are: where a painting stopped under that is let run out. */
  eyes: number;
}

/** From the front to the back, in a window this big with this much room over the top of it. */
export function lineup(
  people: { id: string }[],
  { w, h, over, looks }: { w: number; h: number; over: number; looks: 'left' | 'right' },
): Placed[] {
  const n = people.length;
  // Fewer of them are nearer to.
  const head = Math.min(h * 0.4, (w * 0.86) / (n + 0.72));
  const step = n > 1 ? Math.min(head * 1.34, (w - head * 1.9) / (n - 1)) : 0;
  const lead = (w - step * (n - 1) + head * 1.05) / 2;
  return people.flatMap(({ id }, i) => {
    const size = head * (1 - i * 0.035);
    const nose = lead + step * i;
    // Up at the back, and never so far that what is on their head is off the card.
    const y = Math.max(over + h * 0.4 - i * head * 0.13, topOf(id) * size + 4);
    const spot = stand(id, { x: looks === 'right' ? nose : w - nose, y, size, looks });
    return spot ? [{ id, spot, eyes: y }] : [];
  });
}
