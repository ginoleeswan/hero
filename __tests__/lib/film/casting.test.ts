import type { HeroTitleCastMember, TitleHero } from '../../../src/lib/db/titles';
import { castingOf, readings } from '../../../src/lib/film/casting';

const hero = (name: string, full_name: string | null = null, fame_score = 50): TitleHero =>
  ({ id: name, name, full_name, fame_score }) as TitleHero;
const as = (...characters: (string | null)[]): HeroTitleCastMember[] =>
  characters.map((character, i) => ({ name: `Actor ${i}`, character, profile_url: null }));
const plays = (heroes: TitleHero[], ...characters: (string | null)[]) =>
  castingOf(as(...characters), heroes).map((h) => h?.name ?? null);

describe('castingOf', () => {
  it('knows somebody by the name nobody calls them', () => {
    const all = [
      hero('Batman', 'Bruce Wayne', 100),
      hero('Catwoman', 'Selina Kyle', 98),
      hero('Bane', null, 97),
      hero('Alfred Pennyworth', 'Alfred Thaddeus Crane Pennyworth', 97),
      hero('Lucius Fox', null, 49),
    ];
    expect(plays(all, 'Bruce Wayne', 'Selina', 'Bane', 'Fox', 'Alfred', 'Foley')).toEqual([
      'Batman',
      'Catwoman',
      'Bane',
      'Lucius Fox',
      'Alfred Pennyworth',
      null,
    ]);
  });

  it('picks the one anybody has heard of when it could be either', () => {
    const all = [hero('Gordon', null, 1), hero('James Gordon', 'James Worthington Gordon', 76)];
    expect(plays(all, 'Commissioner Gordon')).toEqual(['James Gordon']);
  });

  it('reads both names when there are two of them', () => {
    const all = [
      hero('Spider-Man', 'Peter Parker', 100),
      hero('Doctor Octopus', 'Otto Octavius', 95),
      hero('Green Goblin', 'Norman Osborn', 95),
    ];
    expect(
      plays(all, 'Peter Parker / Spider-Man', 'Dr. Otto Octavius / Doc Ock', 'Norman Osborn'),
    ).toEqual(['Spider-Man', 'Doctor Octopus', 'Green Goblin']);
  });

  it('reads past a nickname, an accent and whose voice it is', () => {
    const all = [hero('Tyrion Lannister'), hero('Eowyn'), hero('Elsa')];
    expect(plays(all, "Tyrion 'The Halfman' Lannister", 'Éowyn', 'Elsa (voice)')).toEqual([
      'Tyrion Lannister',
      'Eowyn',
      'Elsa',
    ]);
  });

  it('gives nobody to two people, and goes by whole words', () => {
    expect(plays([hero('Joker')], 'Joker', 'Young Joker')).toEqual(['Joker', null]);
    expect(plays([hero('Man')], 'Manfred', null, '')).toEqual([null, null, null]);
    expect(plays([hero('Spider-Man', null, 100), hero('Man')], 'The Spider-Man')).toEqual([
      'Spider-Man',
    ]);
  });

  it('has nothing to read when nothing is written', () => {
    expect(readings('')).toEqual([]);
  });
});
