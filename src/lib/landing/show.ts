// What the landing page has to show for itself. All of it is real and all of it goes
// somewhere: the counts were taken from the database, rounded down, on 22 December 2026.
import { SQUADS, type Squad } from '../clash/clash';
import type { Person } from './circles';
import wall from './wall.json';

export const COUNTS: { n: number; plus?: boolean; of: string }[] = [
  { n: 48000, plus: true, of: 'characters' },
  { n: 250, plus: true, of: 'universes' },
  { n: 4100, plus: true, of: 'films, shows and games' },
  { n: 310000, plus: true, of: 'connections' },
];
export const CHARACTERS = COUNTS[0].n.toLocaleString('en-US');

const TMDB = 'https://image.tmdb.org/t/p/w342';
export interface Poster {
  id: string;
  title: string;
  uri: string;
}
/** One of each kind: a film, a cartoon, a series. The first is in front. */
export const POSTERS: Poster[] = (
  [
    ['tmdb:569094', 'Spider-Man: Across the Spider-Verse', '8Vt6mWEReuy4Of61Lnj5Xj704m8'],
    ['tmdb:414906', 'The Batman', '74xTEgt7R36Fpooo50r9T25onhq'],
    ['tmdb:284054', 'Black Panther', 'uxzzxijgPIY7slzFvMotPv8wjKA'],
    ['tmdb:12971', 'Dragon Ball Z', 'yfyToia25GnvjY7FPAGaCm3lKRc'],
    ['tmdb:1891', 'The Empire Strikes Back', 'nNAeTmF4CtdSgMDplXTDPOpYzsX'],
  ] as const
).map(([id, title, file]) => ({ id, title, uri: `${TMDB}/${file}.jpg` }));

const one = (id: string, name: string): Person => ({ id, name, world: '', art: null });

/** The best known family there is, three generations of it. */
export const FAMILY = {
  name: 'House Skywalker',
  path: '/house/skywalker',
  top: one('208', 'Darth Vader'),
  /** The two in the middle are his. The last is with one of them. */
  middle: [one('418', 'Luke'), one('cv-33545', 'Leia'), one('cv-2608', 'Han Solo')],
  last: one('398', 'Kylo Ren'),
};

/** One whole page, in six numbers and three lines. */
export const FILE = {
  who: { ...one('620', 'Spider-Man'), world: 'Marvel' },
  facts: [
    ['Real name', 'Peter Parker'],
    ['First seen', 'Amazing Fantasy #15'],
    ['Powers', '13'],
  ],
  /** In TESTS order. */
  stats: SQUADS.flatMap((s) => s.fighters).find((f) => f.id === '620')?.stats ?? [],
};

const squad = (id: string) => SQUADS.find((s) => s.id === id);
export const TEAMS = [squad('bat-family'), squad('gotham-rogues')].filter(
  (s): s is Squad => s !== undefined,
);

/** Everybody on the wall, by where they are from. The first of each is the big one. */
export const WALL = Object.entries(wall as unknown as Record<string, [string, string][]>).map(
  ([label, all]) => ({ label, all: all.map(([id, name]) => ({ id, name })) }),
);
