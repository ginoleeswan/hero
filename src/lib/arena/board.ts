// What there is to choose a fight from on the Arena: three kinds of fight, and then people.
// Whoever it is, their fights are with who they really fight, the ones anybody would name first.
import { SQUADS } from '../clash/clash';
import type { HeroLite, Matchup } from '../discovery';
import { LAST, stands } from '../debate/stands';
import { spreadRivalries } from '../versus';

export type Kind = 'rivalries' | 'dream' | 'goliath';

export interface KindTopic {
  key: Kind;
  /** Under its picture. */
  label: string;
  /** Over the fights. */
  title: string;
  blurb: string;
  /** Whose picture it is. */
  who: [string, string];
}

export const KINDS: KindTopic[] = [
  {
    key: 'rivalries',
    label: 'The greatest',
    title: 'The greatest rivalries',
    blurb: 'The ones that never get settled.',
    who: ['69', '370'],
  },
  {
    key: 'dream',
    label: 'Marvel or DC',
    title: 'Marvel against DC',
    blurb: 'Two universes, one winner.',
    who: ['332', '644'],
  },
  {
    key: 'goliath',
    label: 'Underdogs',
    title: 'David and Goliath',
    blurb: 'An underdog against a heavyweight.',
    who: ['729', '655'],
  },
];

const KNOWN = new Map(SQUADS.flatMap((s) => s.fighters).map((f) => [f.id, f]));

/** Everybody knows them, they have enemies everybody knows, and no two next to each other are alike. */
const FAMOUS = ['69', '620', '208', '720', '332', '309', '659', '423', '370', '687', '729', '644', '638']; // prettier-ignore
export const PEOPLE: HeroLite[] = FAMOUS.flatMap((id) => {
  const f = KNOWN.get(id);
  return f && stands(id) ? [{ id, name: f.name, portrait_url: f.art }] : [];
});

const grade = (id: string): number => (stands(id) ? (LAST.has(id) ? 1 : 0) : 2);

/** The ones that look their best first, otherwise in the order they were in. */
export function bestFirst(list: Matchup[]): Matchup[] {
  const worst = (m: Matchup) => Math.max(grade(m.a.id), grade(m.b.id));
  return [...list].sort((x, y) => worst(x) - worst(y));
}

/** Fights of one kind, for as many as there is room for, with nobody in two in a row. */
export const fightsOf = (list: Matchup[], most: number): Matchup[] =>
  spreadRivalries(bestFirst(list).slice(0, most));

/** This person against each of the people they fight, who are given likeliest first. */
export const fightsFor = (who: HeroLite, against: HeroLite[], most: number): Matchup[] =>
  bestFirst(against.filter((h) => h.id !== who.id).map((b) => ({ a: who, b }))).slice(0, most);
