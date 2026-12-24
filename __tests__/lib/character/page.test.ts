import {
  bestOf,
  decadesOf,
  introOf,
  leadTitle,
  likeliest,
  shelvesOf,
  shorten,
  sortFacts,
  statsOf,
  talliesOf,
} from '../../../src/lib/character/page';
import type { Fact } from '../../../src/lib/character/page';
import type { HeroTitleCard } from '../../../src/lib/db/titles';

const film = (title: string, voteAverage: number | null, voteCount: number | null, more = {}) =>
  ({ id: title, title, voteAverage, voteCount, mediaType: 'film', year: 2010, backdropUrl: 'b', runtime: 120, ...more }) as HeroTitleCard; // prettier-ignore

describe('statsOf', () => {
  it('has nothing to say about somebody nobody has rated', () => {
    expect(statsOf({})).toBeNull();
    expect(statsOf({ intelligence: '0', strength: 'null', speed: '0' })).toBeNull();
  });
  it('has all six once there is one, and knows which is the best of them', () => {
    const stats = statsOf({ intelligence: '81', combat: '90', speed: 'null' })!;
    expect(stats).toHaveLength(6);
    expect(stats.find((s) => s.key === 'speed')?.value).toBeNull();
    expect(bestOf(stats).label).toBe('Fighting');
  });
});

describe('leadTitle', () => {
  it('is one that people have seen, and not the best score out of ten of them', () => {
    const titles = [film('Knightfall', 9, 10), film('The Dark Knight', 8.5, 36000)];
    expect(leadTitle(titles, 'Batman')?.title).toBe('The Dark Knight');
  });
  it('is theirs before it is somebody else’s', () => {
    const titles = [film('Joker', 8.1, 28000), film('Batman Begins', 7.7, 22000)];
    expect(leadTitle(titles, 'Batman')?.title).toBe('Batman Begins');
    expect(leadTitle([film('Spider-Man', 7, 9000), film('Venom', 7.2, 9000)], 'Spider-Man')?.title).toBe('Spider-Man'); // prettier-ignore
  });
  it('is not a short when there is a film', () => {
    const titles = [film('Once Upon a Studio', 8.3, 435, { runtime: 9 }), film('Wreck-It', 7.2, 8000)]; // prettier-ignore
    expect(leadTitle(titles, 'Moana')?.title).toBe('Wreck-It');
  });
  it('is nothing without a picture to go right across', () => {
    expect(leadTitle([film('Batman', 8, 9000, { backdropUrl: null })], 'Batman')).toBeNull();
    expect(leadTitle(null, 'Batman')).toBeNull();
  });
});

describe('likeliest', () => {
  const who = (id: string, alignment: string, publisher = 'DC Comics') => ({ id, alignment, publisher }); // prettier-ignore
  const batman = { alignment: 'good', publisher: 'DC Comics' };
  it('puts the villains first among his enemies, and still has everybody', () => {
    const people = [who('superman', 'good'), who('joker', 'bad'), who('thanos', 'bad', 'Marvel')];
    expect(likeliest('enemy', batman, people).map((p) => p.id)).toEqual(['joker', 'superman', 'thanos']); // prettier-ignore
  });
  it('leaves nobody out of his allies, whichever side they are on', () => {
    const people = [who('joker', 'bad'), who('robin', 'good')];
    expect(likeliest('ally', batman, people).map((p) => p.id)).toEqual(['robin', 'joker']);
  });
});

describe('what is under their name', () => {
  it('says who they are with whatever there is of it', () => {
    expect(introOf('Bruce Wayne', 'Hero', 'Human')).toBe('Bruce Wayne. Hero, human.');
    expect(introOf(null, null, 'Radiation')).toBe('Powers from radiation.');
    expect(introOf(null, 'Hero', 'Trained')).toBe('Hero, highly trained.');
    expect(introOf(null, null, null)).toBe('');
  });
  it('leaves out a number there is not one of', () => {
    expect(talliesOf({ year: 1939, issues: 24975, screen: 0 })).toEqual([
      { label: 'First seen', value: '1939' },
      { label: 'Comics', value: '24,975' },
    ]);
    expect(talliesOf({ year: null, issues: 1, screen: null })).toEqual([{ label: 'Comic', value: '1' }]); // prettier-ignore
  });
});

describe('where each fact goes', () => {
  const fact = (label: string, value: string, long = false) => ({ label, value, long }) as Fact;
  const all = [
    fact('Side', 'Hero'),
    fact('Real name', 'Bruce Wayne'),
    fact('Height', "5'10 / 178 cm"),
    fact('Weight', '170 lb / 77 kg'),
    fact('Eyes', 'Blue'),
    fact('Hair', 'Black, and grey at the sides'),
    fact('Also known as', 'Matches Malone, The Bat'),
  ];
  const at = (facts: Fact[]) => facts.map((f) => f.label);

  it('puts what he looks like on the picture of him, unless there is too much of it', () => {
    const { looks, traits, lines, names } = sortFacts(all, true);
    expect(at(looks)).toEqual(['Weight', 'Eyes']);
    expect(at(traits)).toEqual(['Side']);
    // How tall he is has a line of its own up there.
    expect(at(lines)).toEqual(['Real name', 'Hair']);
    expect(names).toEqual(['Matches Malone', 'The Bat']);
  });

  it('loses nothing when there is no picture', () => {
    const { looks, traits, lines } = sortFacts(all, false);
    expect(looks).toEqual([]);
    expect([...at(traits), ...at(lines)].sort()).toEqual(
      ['Eyes', 'Hair', 'Height', 'Real name', 'Side', 'Weight'], // prettier-ignore
    );
  });
});

describe('the shelves', () => {
  it('keeps every title there is, newest first', () => {
    const titles = [film('A', 1, 1, { year: 1989 }), film('B', 1, 1, { year: 2022 }), film('C', 1, 1, { year: null }), film('D', 1, 1, { mediaType: 'game' })]; // prettier-ignore
    const [films, games] = shelvesOf(titles);
    expect(films.titles.map((t) => t.title)).toEqual(['B', 'A', 'C']);
    expect(games.titles).toHaveLength(1);
    expect(decadesOf(films.titles).map((d) => d.label)).toEqual(['2020s', '1980s', 'No date']);
  });
  it('shortens a list of names between two of them', () => {
    const names = 'The Dark Knight, '.repeat(12);
    expect(shorten(names)).toMatch(/Knight…$|Dark…$|The…$/);
    expect(shorten('Bruce Wayne')).toBe('Bruce Wayne');
  });
});
