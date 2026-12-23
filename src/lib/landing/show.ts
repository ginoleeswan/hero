// What the landing page has to show for itself. All of it is real and all of it goes
// somewhere: the number was taken from the database, rounded down, on 22 December 2026.
import { SQUADS, type Squad } from '../clash/clash';

export const CHARACTERS = '48,000';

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
