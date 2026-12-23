// Who to go to from the end of somebody's page: an enemy, a friend, somebody off one of their
// teams, and round again. Whoever is first of their kind has been at the front of the page
// already, so it is the ones after them.
import { stands } from '../debate/stands';
import type { TeamFaces } from '../db/teams';
import { closestFirst, type Group, type Tie } from './circle';

export interface NextUp {
  id: string;
  name: string;
  image_url: string | null;
  portrait_url: string | null;
  image_md_url: string | null;
  why: string;
}

const MOST = 6;
const WHY: Record<Tie, string> = { enemy: 'An enemy', ally: 'An ally', teammate: 'On their team', story: 'In their story' }; // prettier-ignore
const NOTHING = { kin: new Set<string>(), against: new Set<string>() };

export function nextUp(about: string, groups: Group[], teams: TeamFaces[]): NextUp[] {
  const lists: NextUp[][] = groups.map((g) =>
    closestFirst(about, g, NOTHING)
      .filter((p) => stands(p.id))
      .slice(1)
      .map(({ id, name, image_url, portrait_url, image_md_url }) => ({
        id,
        name,
        image_url,
        portrait_url,
        image_md_url,
        why: WHY[g.key],
      })),
  );
  lists.push(
    teams.flatMap(
      (t) =>
      t.people
        .filter((p) => stands(p.id))
        .slice(0, 3)
        .map((p) => ({ ...p, image_url: null, portrait_url: null, image_md_url: null, why: t.name })), // prettier-ignore
    ),
  );
  const seen = new Set([about]);
  const out: NextUp[] = [];
  for (let i = 0; out.length < MOST && lists.some((l) => l.length > i); i++)
    for (const list of lists) {
      const one = list[i];
      if (!one || seen.has(one.id) || out.length >= MOST) continue;
      seen.add(one.id);
      out.push(one);
    }
  return out;
}
