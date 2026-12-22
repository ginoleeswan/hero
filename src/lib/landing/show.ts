// What the landing page has to show for itself. All of it is real and all of it goes
// somewhere: the number was taken from the database, rounded down, on 22 December 2026.
import { SQUADS, type Squad } from '../clash/clash';

export const CHARACTERS = '48,000';

const TMDB = 'https://image.tmdb.org/t/p/w342';
export interface Poster {
  id: string;
  title: string;
  uri: string;
}
/** What Darth Vader is in: the films, and the series. */
export const FILMS: Poster[] = (
  [
    ['tmdb:1891', 'The Empire Strikes Back', 'nNAeTmF4CtdSgMDplXTDPOpYzsX'],
    ['tmdb:60554', 'Star Wars Rebels', 'eLrScs6Bs26JMcS8hiZhf7YRROr'],
    ['tmdb:11', 'Star Wars', '6FfCtAuVAW8XJjZ7eWeLibRLWTw'],
    ['tmdb:92830', 'Obi-Wan Kenobi', '4Lok3HBSfbQxibQZBygoVCwKKrZ'],
    ['tmdb:1892', 'Return of the Jedi', 'jQYlydvHm3kUix1f8prMucrplhm'],
    ['tmdb:330459', 'Rogue One: A Star Wars Story', 'i0yw1mFbB7sNGHCs7EXZPzFkdA1'],
    ['tmdb:1895', 'Star Wars: Episode III - Revenge of the Sith', 'xfSAoBEm9MNBjmlNcDYLvLSMlnq'],
    ['tmdb:114461', 'Ahsoka', 'eiJeWeCAEZAmRppnXHiTWDcCd3Q'],
  ] as const
).map(([id, title, file]) => ({ id, title, uri: `${TMDB}/${file}.jpg` }));

/** His page, in six numbers and three lines. */
export const FILE = {
  facts: [
    ['Real name', 'Anakin Skywalker'],
    ['First seen', 'Star Wars, 1977'],
    ['Powers', '27'],
  ],
  /** In TESTS order. */
  stats: SQUADS.flatMap((s) => s.fighters).find((f) => f.id === '208')?.stats ?? [],
};

const squad = (id: string) => SQUADS.find((s) => s.id === id);
export const TEAMS = [squad('bat-family'), squad('gotham-rogues')].filter(
  (s): s is Squad => s !== undefined,
);

/** Going by on the ribbon, one from each corner of it after another. */
export const NAMES = [
  'Spider-Man',
  'Wonder Woman',
  'Darth Vader',
  'Pikachu',
  'Black Panther',
  'Storm',
  'Goku',
  'Mario',
  'Princess Leia',
  'Batman',
  'Catwoman',
  'Sub-Zero',
  'Yoda',
  'Iron Man',
  'Harley Quinn',
  'Naruto Uzumaki',
  'Maleficent',
  'Geralt of Rivia',
  'Aquaman',
  'Lara Croft',
];
