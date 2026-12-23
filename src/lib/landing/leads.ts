// Who the story is about. One of them all the way through, and somebody else tomorrow: the
// page says "every universe", so it cannot always be the same one. Each has all that the story
// needs: another name, a family page, films, and enough people with a cut-out to stand with
// them. Everything said here was checked, and all of it goes somewhere.
import { SQUADS } from '../clash/clash';
import type { Person } from './circles';

export interface Somebody {
  id: string;
  name: string;
}
export interface Poster {
  id: string;
  title: string;
  uri: string;
}
type Looks = 'left' | 'right';
/** Who, what they are to the lead, and the colour of the light they are in. */
export type Known = [id: string, name: string, word: string, hue: string];
/** Who, what they are to the lead, and where: from the middle, and from the top of the space
 *  there is for them, and how big, in heads of the lead's. */
export type Relation = [id: string, name: string, word: string, x: number, y: number, size: number, looks: Looks, z: number]; // prettier-ignore

/** Two sides, for two, three and four in each, from the middle outwards. */
export type TwoSides = { left: Somebody[]; right: Somebody[] }[];

export interface Lead extends Somebody {
  key: string;
  /** Both names, in the order they go by. The second is the one you may not have known. */
  names: [string, string];
  /** The light they are in while it is about who they know. */
  hue: string;
  /** How far the back of the head goes out from the middle of it, in heads. */
  behind: number;
  /** Behind them, for their page, their films and their family. */
  lights: [string, string, string | null];
  /** Who they step out from. */
  crowd: TwoSides;
  facts: [what: string, is: string][];
  /** In TESTS order. */
  stats: number[];
  films: Poster[];
  /** Whoever the light goes to, in turn, and back. What each did is to whoever was before. */
  chain: [id: string, name: string, did: string][];
  /** The first three of the chain, one at the top on each side, and two there is only room for
   *  on a wide screen. */
  known: Known[];
  /** Who else knows each other, for when all of it is there. */
  also: [string, string][];
  family: Record<'tall' | 'wide', Relation[]>;
  house: string;
  /** Who is in the middle of "Your turn" below: not the same one twice, and somebody with a
   *  cut-out for everybody round them. */
  next: Person;
}

const TMDB = 'https://image.tmdb.org/t/p/w342';
const posters = (all: [id: string, title: string, file: string][]): Poster[] =>
  all.map(([id, title, file]) => ({ id: `tmdb:${id}`, title, uri: `${TMDB}/${file}.jpg` }));
const statsOf = (id: string) =>
  SQUADS.flatMap((s) => s.fighters).find((f) => f.id === id)?.stats ?? [];
const list = (...all: [string, string][]): Somebody[] => all.map(([id, name]) => ({ id, name }));

const SPIDER_MAN: [string, string] = ['620', 'Spider-Man'];
const WONDER_WOMAN: [string, string] = ['720', 'Wonder Woman'];
const GOKU: [string, string] = ['289', 'Goku'];
const HULK: [string, string] = ['332', 'Hulk'];
const HARLEY: [string, string] = ['309', 'Harley Quinn'];
const VADER: [string, string] = ['208', 'Darth Vader'];
const MARIO: [string, string] = ['h_850dd0ee-0b63-44bd-8936-da706517d07a', 'Mario'];
const MALEFICENT: [string, string] = ['h_74c34420-461e-4f2c-8a0d-12e4a533e324', 'Maleficent'];
const AHSOKA: [string, string] = ['cv-55028', 'Ahsoka Tano'];
const GERALT: [string, string] = ['cv-49020', 'Geralt of Rivia'];
const NAMI: [string, string] = ['cv-49784', 'Nami'];
const ZELDA: [string, string] = ['cv-46231', 'Princess Zelda'];
const SUB_ZERO: [string, string] = ['cv-42244', 'Sub-Zero'];

const BATMAN: Person = { id: '69', name: 'Batman', world: 'DC Comics', real: 'Bruce Wayne', art: null }; // prettier-ignore
const LEIA: Person = { id: 'cv-33545', name: 'Princess Leia', world: 'Star Wars', art: null };

export const LEADS: Lead[] = [
  {
    key: 'vader',
    id: '208',
    name: 'Darth Vader',
    names: ['Darth Vader', 'Anakin Skywalker'],
    hue: '#e8401f',
    behind: 1.3,
    lights: ['#d8321a', '#1d6f9e', null],
    crowd: [
      { left: list(SPIDER_MAN, WONDER_WOMAN), right: list(VADER, HULK) },
      { left: list(SPIDER_MAN, MARIO, WONDER_WOMAN), right: list(VADER, HULK, HARLEY) },
      {
        left: list(SPIDER_MAN, GOKU, MARIO, WONDER_WOMAN),
        right: list(VADER, HULK, MALEFICENT, HARLEY),
      },
    ],
    facts: [
      ['Real name', 'Anakin Skywalker'],
      ['First seen', 'Star Wars, 1977'],
      ['Powers', '27'],
    ],
    stats: statsOf('208'),
    films: posters([
      ['1891', 'The Empire Strikes Back', 'nNAeTmF4CtdSgMDplXTDPOpYzsX'],
      ['60554', 'Star Wars Rebels', 'eLrScs6Bs26JMcS8hiZhf7YRROr'],
      ['11', 'Star Wars', '6FfCtAuVAW8XJjZ7eWeLibRLWTw'],
      ['92830', 'Obi-Wan Kenobi', '4Lok3HBSfbQxibQZBygoVCwKKrZ'],
      ['1892', 'Return of the Jedi', 'jQYlydvHm3kUix1f8prMucrplhm'],
      ['330459', 'Rogue One: A Star Wars Story', 'i0yw1mFbB7sNGHCs7EXZPzFkdA1'],
      ['1895', 'Star Wars: Episode III - Revenge of the Sith', 'xfSAoBEm9MNBjmlNcDYLvLSMlnq'],
      ['114461', 'Ahsoka', 'eiJeWeCAEZAmRppnXHiTWDcCd3Q'],
    ]),
    chain: [
      ['cv-2206', 'Obi-Wan Kenobi', 'Trained Vader.'],
      ['207', 'Darth Maul', 'Killed Obi-Wan’s master.'],
      ['cv-55028', 'Ahsoka Tano', 'Captured Maul.'],
      ['208', 'Darth Vader', 'Trained Ahsoka.'],
    ],
    known: [
      ['cv-2206', 'Obi-Wan', 'Old master', '#3d9be0'],
      ['207', 'Maul', 'Rival', '#d3202b'],
      ['cv-55028', 'Ahsoka', 'Old student', '#e8762c'],
      ['418', 'Luke', 'Son', '#4fb6b0'],
      ['127', 'Boba Fett', 'Hired him', '#7fae3a'],
      ['cv-6335', 'C-3PO', 'Built him', '#e0a52c'],
      ['h_3420c0c3-78e7-4c78-a8db-3d28d48151f2', 'Tarkin', 'Commander', '#6d7fd6'],
    ],
    also: [
      ['cv-2206', '418'],
      ['127', 'cv-55028'],
      ['cv-2206', 'cv-6335'],
      ['h_3420c0c3-78e7-4c78-a8db-3d28d48151f2', 'cv-55028'],
    ],
    family: {
      tall: [
        ['418', 'Luke Skywalker', 'His son', -0.09, 0.48, 0.78, 'right', 3],
        ['cv-33545', 'Leia Organa', 'His daughter', 0.09, 0.5, 0.74, 'left', 3],
        ['398', 'Kylo Ren', 'His grandson', 0.12, 0.76, 0.66, 'right', 5],
      ],
      wide: [
        ['cv-2608', 'Han Solo', 'Married his daughter', 0.33, 0.52, 0.76, 'left', 2],
        ['418', 'Luke Skywalker', 'His son', -0.14, 0.6, 0.84, 'right', 3],
        ['cv-33545', 'Leia Organa', 'His daughter', 0.13, 0.62, 0.8, 'left', 4],
        ['398', 'Kylo Ren', 'His grandson', -0.33, 0.55, 0.74, 'right', 2],
      ],
    },
    house: 'skywalker',
    next: BATMAN,
  },
  {
    key: 'batman',
    id: '69',
    name: 'Batman',
    names: ['Batman', 'Bruce Wayne'],
    hue: '#e0a52c',
    behind: 1.02,
    lights: ['#c98a12', '#1d6f9e', null],
    crowd: [
      { left: list(SPIDER_MAN, ZELDA), right: list(['69', 'Batman'], AHSOKA) },
      {
        left: list(SPIDER_MAN, GERALT, WONDER_WOMAN),
        right: list(['69', 'Batman'], MARIO, AHSOKA),
      },
      {
        left: list(SPIDER_MAN, GOKU, GERALT, WONDER_WOMAN),
        right: list(['69', 'Batman'], MARIO, MALEFICENT, AHSOKA),
      },
    ],
    facts: [
      ['Real name', 'Bruce Wayne'],
      ['First seen', 'May 1939'],
      // The page counts fifteen "powers" for him, and nobody would let that go.
      ['Comics', '24,000+'],
    ],
    stats: statsOf('69'),
    films: posters([
      ['155', 'The Dark Knight', 'qJ2tW6WMUDux911r6m7haRef0WH'],
      ['2098', 'Batman: The Animated Series', 'lBomQFW1vlm1yUYMNSbFZ45R4Ox'],
      ['414906', 'The Batman', '74xTEgt7R36Fpooo50r9T25onhq'],
      ['2287', 'Batman', '1ZEJuuDh0Zpi5ELM3Zev0GBhQ3R'],
      ['268', 'Batman', 'cij4dd21v2Rk2YtUQbV5kW69WB2'],
      ['324849', 'The Lego Batman Movie', 'snGwr2gag4Fcgx2OGmH9otl6ofW'],
      ['272', 'Batman Begins', 'sPX89Td70IDDjVr85jdSBb4rWGr'],
      ['513', 'Batman Beyond', 'qAcF9tpWip7BGNad0NtUdt2ZWAz'],
    ]),
    chain: [
      ['17', 'Alfred Pennyworth', 'Raised Batman.'],
      ['cv-6129', 'Bane', 'Killed Alfred.'],
      ['165', 'Catwoman', 'Killed Bane.'],
      ['69', 'Batman', 'Proposed to Catwoman.'],
    ],
    known: [
      ['17', 'Alfred', 'Butler', '#c9b48a'],
      ['cv-6129', 'Bane', 'Broke his back', '#d3202b'],
      ['165', 'Catwoman', 'Great love', '#8a63d6'],
      ['561', 'Robin', 'Partner', '#4fb6b0'],
      ['370', 'Joker', 'Archenemy', '#7fae3a'],
      ['63', 'Batgirl', 'Ally', '#e8762c'],
      ['538', 'Ra’s Al Ghul', 'Enemy', '#6d7fd6'],
    ],
    also: [
      ['17', '561'],
      ['370', '165'],
      ['17', '63'],
      ['538', 'cv-6129'],
    ],
    family: {
      tall: [
        ['cv-1691', 'Nightwing', 'Adopted son', -0.09, 0.48, 0.78, 'right', 3],
        ['cv-4917', 'Talia al Ghul', 'Damian’s mother', 0.09, 0.5, 0.74, 'left', 3],
        ['cv-42413', 'Damian Wayne', 'His son', 0.12, 0.76, 0.66, 'right', 5],
      ],
      wide: [
        ['cv-3602', 'Thomas Wayne', 'His father', 0.33, 0.54, 0.86, 'left', 2],
        ['cv-42413', 'Damian Wayne', 'His son', -0.14, 0.62, 0.88, 'right', 3],
        ['cv-4917', 'Talia al Ghul', 'Damian’s mother', 0.13, 0.63, 0.88, 'left', 4],
        ['cv-1691', 'Nightwing', 'Adopted son', -0.33, 0.54, 0.86, 'right', 2],
      ],
    },
    house: 'wayne',
    next: LEIA,
  },
  {
    key: 'magneto',
    id: '423',
    name: 'Magneto',
    names: ['Magneto', 'Erik Lehnsherr'],
    hue: '#c2359a',
    behind: 1.02,
    lights: ['#a3246f', '#1d6f9e', null],
    crowd: [
      { left: list(WONDER_WOMAN, NAMI), right: list(['423', 'Magneto'], AHSOKA) },
      { left: list(WONDER_WOMAN, MARIO, NAMI), right: list(['423', 'Magneto'], SUB_ZERO, AHSOKA) },
      {
        left: list(WONDER_WOMAN, GOKU, MARIO, NAMI),
        right: list(['423', 'Magneto'], SUB_ZERO, HULK, AHSOKA),
      },
    ],
    facts: [
      ['Real name', 'Erik Lehnsherr'],
      ['First seen', 'The X-Men, 1963'],
      ['Powers', '18'],
    ],
    stats: statsOf('423'),
    films: posters([
      ['36657', 'X-Men', 'bRDAc4GogyS9ci3ow7UnInOcriN'],
      ['4574', 'X-Men', '2OFwsFhAobczgJWnVdwd9oZAF2N'],
      ['127585', 'X-Men: Days of Future Past', 'tYfijzolzgoMOtegh1Y7j2Enorg'],
      ['49538', 'X-Men: First Class', 'hNEokmUke0dazoBhttFN0o3L7Xv'],
      ['668', 'X-Men: Evolution', 'At5aZIKkN8zHTAXOnQR9D3b7usW'],
      ['36658', 'X2', 'bst4alFUXCxISwdRUKSMhhkrX1M'],
      ['246655', 'X-Men: Apocalypse', '2mtQwJKVKQrZgTz49Dizb25eOQQ'],
      ['36668', 'X-Men: The Last Stand', 'a2xicU8DpKtRizOHjQLC1JyCSRS'],
    ]),
    chain: [
      ['480', 'Mystique', 'Broke Magneto out of prison.'],
      ['527', 'Professor X', 'Grew up with Mystique.'],
      ['550', 'Red Skull', 'Stole Professor X’s brain.'],
      ['423', 'Magneto', 'Killed Red Skull.'],
    ],
    known: [
      ['480', 'Mystique', 'Old ally', '#3d7be0'],
      ['527', 'Professor X', 'Old friend', '#e0a52c'],
      ['550', 'Red Skull', 'Enemy', '#d3202b'],
      ['579', 'Scarlet Witch', 'Daughter', '#e8401f'],
      ['536', 'Quicksilver', 'Son', '#4fb6b0'],
      ['cv-4563', 'Sabretooth', 'Henchman', '#c98a12'],
      ['35', 'Apocalypse', 'Old master', '#6d7fd6'],
    ],
    also: [
      ['480', '579'],
      ['480', 'cv-4563'],
      ['35', '527'],
      ['536', '35'],
    ],
    family: {
      tall: [
        ['536', 'Quicksilver', 'His son', -0.09, 0.5, 0.9, 'right', 3],
        ['579', 'Scarlet Witch', 'His daughter', 0.09, 0.52, 0.86, 'left', 3],
        ['697', 'Vision', 'Married his daughter', 0.12, 0.76, 0.76, 'right', 5],
      ],
      wide: [
        ['536', 'Quicksilver', 'His son', -0.16, 0.62, 1, 'right', 3],
        ['579', 'Scarlet Witch', 'His daughter', 0.15, 0.62, 1, 'left', 4],
        ['697', 'Vision', 'Married his daughter', 0.36, 0.54, 0.9, 'left', 2],
      ],
    },
    house: 'maximoff',
    next: BATMAN,
  },
  {
    key: 'superman',
    id: '644',
    name: 'Superman',
    // He was painted at work, so it is the other name that is the surprise.
    names: ['Clark Kent', 'Superman'],
    hue: '#3f7fe0',
    behind: 1.02,
    lights: ['#1f5fc4', '#b3321f', null],
    crowd: [
      { left: list(VADER, ZELDA), right: list(['644', 'Superman'], HULK) },
      { left: list(VADER, MARIO, ZELDA), right: list(['644', 'Superman'], HULK, NAMI) },
      {
        left: list(VADER, GOKU, MARIO, ZELDA),
        right: list(['644', 'Superman'], HULK, SUB_ZERO, NAMI),
      },
    ],
    facts: [
      ['Day job', 'Reporter'],
      ['First seen', 'Action Comics, 1938'],
      ['Powers', '34'],
    ],
    stats: statsOf('644'),
    films: posters([
      ['1061474', 'Superman', 'ombsmhYUqR4qqOLOxAyr5V8hbyv'],
      ['4604', 'Smallville', 'mHZSq8LA5Dt48JjaOZ5tcPXQRVN'],
      ['1924', 'Superman', 'd7px1FQxW4tngdACVRsCSaZq0Xl'],
      ['125928', 'My Adventures with Superman', 'tMslOS7noUUjc8BLvePk2QsV75v'],
      ['49521', 'Man of Steel', '8GFtkImmK0K1VaUChR0n9O61CFU'],
      ['95057', 'Superman & Lois', 'vlv1gn98GqMnKHLSh0dNciqGfBl'],
      ['4303', 'Superman: The Animated Series', 'p7FauEh0yeZtIPWnD3pBvG6j8sd'],
      ['4515', 'Lois & Clark: The New Adventures of Superman', '1LbPs6i1h4BKjVUwK5S9GjPCydi'],
    ]),
    chain: [
      ['cv-1808', 'Lois Lane', 'Gave Superman his name.'],
      ['405', 'Lex Luthor', 'Pushed Lois off a roof.'],
      ['cv-1686', 'Superboy', 'Was cloned from Luthor.'],
      ['644', 'Superman', 'Gave Superboy his name.'],
    ],
    known: [
      ['cv-1808', 'Lois Lane', 'Wife', '#e8762c'],
      ['405', 'Lex Luthor', 'Archenemy', '#7fae3a'],
      ['cv-1686', 'Superboy', 'His clone', '#d3202b'],
      ['643', 'Supergirl', 'Cousin', '#e0a52c'],
      ['278', 'Zod', 'Enemy', '#8a63d6'],
      ['396', 'Krypto', 'Best friend', '#4fb6b0'],
      ['230', 'Doomsday', 'Killed him', '#c2452b'],
    ],
    also: [
      ['cv-1808', '643'],
      ['cv-1808', '396'],
      ['405', '230'],
      ['278', '230'],
    ],
    family: {
      tall: [
        ['cv-1808', 'Lois Lane', 'His wife', -0.09, 0.48, 0.78, 'right', 3],
        ['643', 'Supergirl', 'His cousin', 0.09, 0.5, 0.76, 'left', 3],
        ['cv-1686', 'Superboy', 'His clone', 0.12, 0.76, 0.66, 'right', 5],
      ],
      wide: [
        ['h_89ff9c2c-5768-483b-be41-e723ef0df460', 'Jor-El', 'His father', 0.33, 0.52, 0.76, 'left', 2], // prettier-ignore
        ['cv-1808', 'Lois Lane', 'His wife', -0.14, 0.6, 0.82, 'right', 3],
        ['643', 'Supergirl', 'His cousin', 0.13, 0.62, 0.82, 'left', 4],
        ['cv-1686', 'Superboy', 'His clone', -0.33, 0.55, 0.74, 'right', 2],
      ],
    },
    house: 'el',
    next: LEIA,
  },
];

/** Whoever's day it is. The same all over the world, like everything else that is daily. */
export function leadFor(day: string, asked: string | null = null): Lead {
  const wanted = LEADS.find(({ key }) => key === asked);
  if (wanted) return wanted;
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
  return LEADS[n % LEADS.length] ?? LEADS[0];
}
