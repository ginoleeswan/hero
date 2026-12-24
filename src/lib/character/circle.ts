// Everybody in somebody's life, by what they are to them, and where two of them stand for it.
// An enemy is facing them. Anybody on their side is next to them, looking the same way, the
// way there are two people on a coin.
import type { RelatedHeroCard, RelationKind } from '../db/heroes';
import { famousPair } from '../debate/famous';
import { frontOf, stand, type Standing } from '../debate/stand';
import { LAST, stands } from '../debate/stands';
import { likeliest } from './page';

export type Tie = RelationKind;
export interface Group {
  key: Tie;
  label: string;
  /** When it is the only one there is. */
  alone: string;
  people: RelatedHeroCard[];
}

const TIES: Omit<Group, 'people'>[] = [
  { key: 'enemy', label: 'Enemies', alone: 'Their enemies' },
  { key: 'ally', label: 'Allies', alone: 'Their allies' },
  { key: 'teammate', label: 'Team', alone: 'Their teammates' },
  { key: 'story', label: 'In the story', alone: 'In their story' },
];

export type Related = Record<'enemies' | 'allies' | 'teammates' | 'story', RelatedHeroCard[]>;
const FROM = { enemy: 'enemies', ally: 'allies', teammate: 'teammates', story: 'story' } as const;

const opposed = (a?: string | null, b?: string | null) =>
  (a === 'good' && b === 'bad') || (a === 'bad' && b === 'good');

export function circleOf(
  about: { publisher?: string | null; alignment?: string | null },
  related: Partial<Related> | undefined,
): Group[] {
  const from = (key: Tie) => related?.[FROM[key]] ?? [];
  // Batman against Superman is a famous fight, and he is still a friend first. Whoever is written
  // down as both is an enemy only from the other side of good and evil.
  const friends = new Set([...from('ally'), ...from('teammate')].map((p) => p.id));
  const falling = (p: RelatedHeroCard) =>
    friends.has(p.id) && !opposed(about.alignment, p.alignment);
  // Nobody is in it twice. Whatever they are first is what they are most.
  const seen = new Set<string>();
  const groups = TIES.map((tie) => {
    const people = from(tie.key).filter(
      (p) => !seen.has(p.id) && !(tie.key === 'enemy' && falling(p)),
    );
    people.forEach((p) => seen.add(p.id));
    const sided = tie.key === 'enemy' || tie.key === 'ally';
    return {
      ...tie,
      people: sided ? likeliest(tie.key as 'enemy' | 'ally', about, people) : people,
    };
  });
  // One or two left over from a team are not worth a place of their own.
  const [ally, team] = [groups[1], groups[2]];
  if (ally.people.length && team.people.length < 3) ally.people.push(...team.people.splice(0));
  return groups.filter((g) => g.people.length > 0);
}

/**
 * Whoever can be stood next to them first, and of those the ones anybody would think of:
 * the famous fights, then family, then whoever somebody has written about. Nobody is left
 * out, but an enemy who was once on the same team is the last of anybody on it.
 */
export function closestFirst(
  id: string,
  { key, people }: Pick<Group, 'key' | 'people'>,
  {
    kin,
    against,
    notes = {},
  }: { kin: ReadonlySet<string>; against: ReadonlySet<string>; notes?: Record<string, string> },
): RelatedHeroCard[] {
  const near = (o: string) => {
    if (key === 'enemy' && famousPair(id, o)) return 0;
    return (o in notes ? 0 : 2) + (kin.has(o) ? 1 : 2);
  };
  const rank = ({ id: o }: RelatedHeroCard) =>
    (!stands(o) ? 20 : LAST.has(o) ? 10 : 0) +
    near(o) +
    (key !== 'enemy' && against.has(o) ? 40 : 0);
  return [...people].sort((a, b) => rank(a) - rank(b));
}

export interface Together {
  /** The size of one head, which is the same for both and for everybody there is. */
  head: number;
  eyes: number;
  hers: Standing;
  /** Nobody has cut some of them out, and they are in a window on to their painting. */
  theirs: Standing | null;
  frame: { x: number; y: number; w: number; h: number };
  /** The middle of the light behind them. */
  light: number;
}

/** From the middle to the end of each nose, when they are facing each other, in heads. */
const BETWEEN = 0.24;
/** How much further forward the one behind is, so that all of their face is there to see. */
const FORWARD = 1.1;
/** From the end of a nose to the back of a head. */
const BACK = 1.5;

export function together(
  id: string,
  other: string,
  facing: boolean,
  { width, height, head }: { width: number; height: number; head: number },
): Together | null {
  const middle = width / 2;
  const eyes = height - head * 1.42;
  const [mine, more] = [frontOf(id), frontOf(other)];
  const step = FORWARD + mine + more;
  const x = facing
    ? middle - head * (BETWEEN + mine)
    : middle + (head * (BACK - step)) / 2 - head * 0.1;
  const hers = stand(id, { x, y: eyes, size: head, looks: 'right' });
  if (!hers) return null;
  const at = facing ? middle + head * (BETWEEN + more) : x + head * step;
  const theirs = stands(other)
    ? stand(other, { x: at, y: eyes, size: head, looks: facing ? 'left' : 'right' })
    : null;
  const w = Math.min(head * 1.75, width - middle - head * 0.3);
  return {
    head,
    eyes,
    hers,
    theirs,
    frame: { x: middle + head * 0.3, y: eyes - head * 1.05, w, h: head * 2.3 },
    light: facing ? middle : x + head * 0.2,
  };
}
