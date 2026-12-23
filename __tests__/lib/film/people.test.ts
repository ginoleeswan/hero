import type { HeroTitleCastMember, TitleHero } from '../../../src/lib/db/titles';
import { partsOf, rivalsIn, sidesOf } from '../../../src/lib/film/people';

const hero = (id: string, name: string, alignment: string, fame_score = 90): TitleHero =>
  ({ id, name, alignment, fame_score, full_name: null }) as TitleHero;
const cast = (...characters: string[]): HeroTitleCastMember[] =>
  characters.map((character) => ({ name: `${character}'s actor`, character, profile_url: null }));

const BATMAN = hero('69', 'Batman', 'good', 100);
const CATWOMAN = hero('165', 'Catwoman', 'good', 98);
const JOKER = hero('370', 'Joker', 'bad', 99);
const BANE = hero('cv-6129', 'Bane', 'bad', 97);
const CAP = hero('149', 'Captain America', 'good', 100);
const NOBODY = hero('not-painted', 'Foley', 'good', 100);
const names = (sides: ReturnType<typeof sidesOf>) => sides.map((s) => s.map((f) => f.name));

describe('partsOf', () => {
  it('has them in the order of the credits, then whoever is best known, then the rest', () => {
    const { known, others } = partsOf([CATWOMAN, BATMAN, JOKER, BANE], cast('Bane', 'Dr. Pavel'));
    expect(known.map((p) => p.hero?.name)).toEqual(['Bane', 'Batman', 'Joker', 'Catwoman']);
    expect(known[0].actor?.name).toBe("Bane's actor");
    expect(others.map((p) => p.actor?.character)).toEqual(['Dr. Pavel']);
  });
});

describe('sidesOf', () => {
  const sides = (heroes: TitleHero[], ...played: string[]) =>
    names(sidesOf(partsOf(heroes, cast(...played)).known, 4));

  it('puts the good on the left and the bad on the right, as many of each', () => {
    expect(sides([BATMAN, CATWOMAN, JOKER, BANE])).toEqual([
      ['Batman', 'Catwoman'],
      ['Joker', 'Bane'],
    ]);
    expect(sides([BATMAN, CATWOMAN]).map((s) => s.length)).toEqual([1, 1]);
  });

  it('has whoever is really in it in front of whoever is only better known', () => {
    expect(sides([BATMAN, JOKER, BANE], 'Bane', 'Batman')).toEqual([['Batman'], ['Bane']]);
  });

  it('leaves out anybody who cannot stand on their own', () => {
    expect(sides([NOBODY])).toEqual([[], []]);
    expect(sides([NOBODY, BANE])).toEqual([[], ['Bane']]);
  });
});

describe('rivalsIn', () => {
  const rivals = (heroes: TitleHero[], ...played: string[]) =>
    rivalsIn(partsOf(heroes, cast(...played)).known)?.map((f) => f.name) ?? null;

  it('is whoever it is about against the best known of the bad', () => {
    expect(rivals([BATMAN, CATWOMAN, JOKER, BANE], 'Catwoman', 'Batman', 'Bane', 'Joker')).toEqual([
      'Catwoman',
      'Joker',
    ]);
  });

  it('is nobody when they are all on the same side', () => {
    expect(rivals([BATMAN, CATWOMAN])).toBeNull();
    expect(rivals([CAP, BANE])).toBeNull();
  });
});
