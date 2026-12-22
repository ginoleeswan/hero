import type { WatchProvider } from '../../../src/lib/db/titles';
import {
  answerOf,
  lengthOf,
  nameOf,
  placesOf,
  saidOf,
  seriesName,
} from '../../../src/lib/film/words';

const at = (kind: WatchProvider['kind'], ...names: string[]): WatchProvider[] =>
  names.map((name) => ({ name, kind, logoUrl: null }));
const plain = (s: string) => s.replace(/\s+[–-](?=\s)/g, '');

describe('nameOf', () => {
  it.each([
    'Frozen',
    'The Dark Knight Rises',
    'Star Wars: The Force Awakens',
    'DC Showcase - Constantine: The House of Mystery',
    'The Lord of the Rings: The Return of the King',
    'Birds of Prey (and the Fantabulous Emancipation of One Harley Quinn)',
    'Supercalifragilisticexpialidocious',
  ])('says all of it, and it fits: %s', (title) => {
    for (const width of [280, 362, 720, 1180]) {
      const { lines, size } = nameOf(title, width, 80);
      expect(plain(lines.join(' '))).toBe(plain(title));
      expect(size).toBeGreaterThan(14);
      expect(lines.length).toBeLessThanOrEqual(4);
    }
  });

  it('breaks where you would take a breath, and never starts on a dash', () => {
    expect(nameOf('Star Wars: The Force Awakens', 362, 46).lines[0]).toBe('Star Wars:');
    const { lines } = nameOf('DC Showcase - Constantine: The House of Mystery', 362, 46);
    lines.forEach((l) => expect(l).not.toMatch(/^[–-]|[–-]$/));
  });
});

describe('answerOf', () => {
  it('says where, and the one most people have', () => {
    expect(answerOf(at('flatrate', 'fuboTV', 'YouTube TV', 'HBO Max'))).toBe('On HBO Max');
    expect(answerOf(at('flatrate', 'Netflix Standard with Ads'))).toBe('On Netflix');
    expect(answerOf(at('flatrate', 'Disney Plus'))).toBe('On Disney+');
  });

  it('is honest when you have to pay for it, or cannot see it at all', () => {
    expect(answerOf(at('rent', 'Apple TV'))).toBe('Rent or buy it');
    expect(answerOf([])).toBeNull();
  });
});

describe('placesOf', () => {
  it('does not list the same shop twice', () => {
    const all = [...at('rent', 'Apple TV', 'Plex'), ...at('buy', 'Apple TV', 'Amazon')];
    expect(placesOf(all).map((g) => [g.label, g.providers.map((p) => p.name)])).toEqual([
      ['Rent or buy', ['Apple TV']],
      ['Rent', ['Plex']],
      ['Buy', ['Amazon']],
    ]);
  });
});

describe('saidOf', () => {
  it('starts with what they think of it', () => {
    expect(saidOf('I felt this was a tremendous end to it. The rest is weaker.')).toEqual({
      said: 'I felt this was a tremendous end to it.',
      rest: 'The rest is weaker.',
    });
  });

  it('leaves out how it was typed, and loses no words when it never stops', () => {
    expect(saidOf('**Great**\n\nhttps://a.example/b').said).toBe('Great');
    const long = 'word '.repeat(80).trim();
    const { said, rest } = saidOf(long);
    expect(`${said}${rest}`.replace(/…/g, '')).toBe(long);
  });
});

it('says how long it is and what series it is in', () => {
  expect([45, 60, 165].map(lengthOf)).toEqual(['45m', '1h', '2h 45m']);
  expect(seriesName('The Dark Knight Collection')).toBe('The Dark Knight');
});
