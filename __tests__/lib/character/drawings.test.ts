import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { drawingOf, emblemsOf } from '../../../src/lib/character/drawings';

const drawn = (name: string) =>
  existsSync(join(__dirname, '../../../public/backup/clue', `${name}.avif`));

describe('drawingOf', () => {
  it.each([
    ['Works as', 'Reporter for the Daily Planet and novelist', 'from-paper'],
    ['Works as', 'Sith Lord, Supreme Commander of the Imperial Fleet', 'soldier'],
    ['Works as', 'Police captain', 'detective'],
    ['Works as', 'Adventurer', 'belt'],
    ['Based in', 'Death Star', 'planet'],
    ['Based in', 'Xavier Institute, Salem Center, Westchester County, New York', 'mansion'],
    ['Based in', 'Mobile', 'boots'],
    ['Based in', 'Starling City', 'gotham'],
    ['First seen in', 'Detective Comics #27', 'from-comic'],
    ['First seen in', 'Star Wars: Episode IV - A New Hope (1977)', 'from-film'],
    ['First seen in', 'Star Trek S01E01: The Man Trap', 'from-tv'],
    ['First seen in', 'Dracula (1897)', 'from-novel'],
  ])('%s %s: %s', (label, value, name) => {
    expect(drawingOf(label, value)).toBe(name);
  });

  it('goes by where they are now, not by where they used to be', () => {
    expect(drawingOf('Based in', 'New York City; formerly Avengers Mansion')).toBe('gotham');
  });

  it('does not say film or game of what could be either', () => {
    expect(drawingOf('First seen in', 'Mortal Kombat (1992)')).toBe('camera');
    expect(drawingOf('First seen in', 'The Terminator (1984)')).toBe('camera');
  });
});

describe('emblemsOf', () => {
  const USUAL =
    'Origin|Creation|Character Evolution|Major Story Arcs|Powers & Abilities|Weapons and Equipment|Weaknesses|Alternate Versions|Other Media|Personality|Characteristics|Popular Recognition|Merchandise|Video Games|Novels|Trivia|Death|Training|History'.split(
      '|',
    );

  it('has a different one for each of the usual chapters', () => {
    const all = emblemsOf(USUAL);
    expect(new Set(all).size).toBe(USUAL.length);
    expect(all.slice(0, 5)).toEqual(['born-with-it', 'writer', 'hourglass', 'comics', 'bolt']);
  });

  it('does not use one twice when two chapters are about the same thing', () => {
    const [a, b] = emblemsOf(['Powers', 'Abilities']);
    expect(a).not.toBe(b);
  });

  it('only has ones there is a drawing of', () => {
    const strange = Array.from({ length: 9 }, (_, i) => `Chapter ${i}`);
    for (const name of [...emblemsOf(USUAL), ...emblemsOf(strange)]) expect(drawn(name)).toBe(true);
    for (const label of [
      'Real name',
      'Born in',
      'Works as',
      'Based in',
      'First seen in',
      'Created by',
      'Other selves',
      'Race',
      'Height',
    ])
      // prettier-ignore
      expect(drawn(drawingOf(label, 'x'))).toBe(true);
  });
});
