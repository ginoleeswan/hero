// Everybody who matters to somebody: who is with them, who is against them, and what was
// written about the two of them. For the characters most people would name it comes with the
// page, from scripts/landing/build-circles.mjs. For the rest it is asked for.
import { subjectBlurb, subjectKind, subjectRelation, type Neighborhood } from '../db/heroes';
import { nameRank } from '../game/packetRules';
import { CLOUD } from '../game/packets';

export interface Person {
  id: string;
  name: string;
  /** Where they are from, or nothing for somebody who belongs to everybody. */
  world: string;
  /** Their name without the mask on. */
  real?: string;
  /** Their painting. Null for somebody with a cut-out, which is found by their id, or with neither. */
  art: string | null;
}
export interface Tie {
  who: Person;
  /** What they are to the one in the middle. */
  word: string | null;
}
export type Side = 'with' | 'against' | 'like';
export interface Group {
  side: Side;
  ties: Tie[];
}
export interface Circle {
  who: Person;
  groups: Group[];
}

type Raw = [id: string, word?: string];
interface Listed {
  who: [id: string, name: string, world?: string, real?: string, art?: string][];
  circles: Record<string, [Raw[], Raw[], Raw[]]>;
  /** By both of their ids, in order. */
  lines: Record<string, string>;
}
export interface CircleData extends Omit<Listed, 'who'> {
  /** The best known first. */
  people: Map<string, Person>;
}

export const readCircles = ({ who, circles, lines }: Listed): CircleData => ({
  circles,
  lines,
  people: new Map(
    who.map(([id, name, world = '', real, art]) => [
      id,
      { id, name, world, real: real || undefined, art: art ? `${CLOUD}/${art}` : null },
    ]),
  ),
});

let loading: Promise<CircleData> | null = null;
/** Not part of the first download: it is asked for when the scene is nearly there. */
export function loadCircles(): Promise<CircleData> {
  loading ??= import('./circleData')
    .then((m) => m.circleData)
    .catch((err: unknown) => {
      loading = null;
      throw err;
    });
  return loading;
}

const SIDES: Side[] = ['with', 'against', 'like'];
/** The most on each side, so that two sides are one row. */
export const MOST = 3;

/** Who is with them and who is against them. People like them are for when that is nobody. */
function groupsOf(sides: Tie[][]): Group[] {
  const [beside, against, like] = sides;
  const both = beside.length > 0 && against.length > 0;
  return SIDES.map((side, i) => ({
    side,
    ties: side === 'like' ? (both ? [] : like) : sides[i].slice(0, MOST),
  })).filter((g) => g.ties.length > 0);
}

export function circleOf(data: CircleData, id: string): Circle | null {
  const who = data.people.get(id);
  const own = data.circles[id];
  if (!who || !own) return null;
  const sides = own.map((side) =>
    side.flatMap(([them, word]): Tie[] => {
      const person = data.people.get(them);
      return person ? [{ who: person, word: word ?? null }] : [];
    }),
  );
  return { who, groups: groupsOf(sides) };
}

/** What somebody wrote about the two of them. */
export const noteOn = (data: CircleData, a: string, b: string): string | null =>
  data.lines[a < b ? `${a}|${b}` : `${b}|${a}`] ?? null;

/** As much of it as fits on a phone: whole sentences, and at least one that says something. */
export function shortened(note: string, least = 60): string {
  const parts = note.match(/.+?[.!?]["”’]?(?=\s|$)/gs) ?? [note];
  let out = '';
  for (const part of parts) {
    out += part;
    if (out.length >= least) break;
  }
  return out.trim();
}

/** Names for what has been typed so far, the best known first. */
export function findPeople(data: CircleData, query: string, limit: number): Person[] {
  const rank = nameRank(query);
  return [...data.people.values()]
    .map((who, fame) => ({ who, fame, at: rank({ name: who.name, also: who.real }) }))
    .filter((p) => p.at >= 0)
    .sort((a, b) => a.at - b.at || a.fame - b.fame)
    .slice(0, limit)
    .map(({ who }) => who);
}

/** The same for somebody who was asked for. */
export function circleFrom(id: string, { nodes, edges }: Neighborhood): Circle | null {
  const me = nodes.find((n) => n.id === id);
  if (!me) return null;
  const person = (n: (typeof nodes)[number]): Person => ({
    id: n.id,
    name: n.name,
    world: n.publisher ?? '',
    art: n.portrait_url ?? n.image_md_url ?? n.image_url,
  });
  const near = nodes
    .filter((n) => n.id !== id)
    .map((n) => ({ n, kind: subjectKind(edges, id, n.id) }))
    .sort((a, b) => Number(b.kind === 'family') - Number(a.kind === 'family') || (b.n.fame_score ?? 0) - (a.n.fame_score ?? 0)); // prettier-ignore
  const side = (kinds: string[]) =>
    near
      .filter(({ kind }) => kind !== null && kinds.includes(kind))
      .map(({ n }): Tie => ({ who: person(n), word: subjectRelation(edges, id, n.id) }));
  return { who: person(me), groups: groupsOf([side(['family', 'ally', 'teammate']), side(['enemy']), []]) }; // prettier-ignore
}

export const noteFrom = ({ edges }: Neighborhood, id: string, other: string): string | null =>
  subjectBlurb(edges, id, other);
