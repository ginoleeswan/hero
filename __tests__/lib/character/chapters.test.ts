import { contentsOf, slugOf, spineOf, takes, thickness } from '../../../src/lib/character/chapters';

const row = (title: string | null, words: number) => ({ title, words });

describe('the chapters of a story', () => {
  it('counts every word, and leaves out what is not worth going to', () => {
    const { chapters, minutes } = contentsOf([
      row(null, 230),
      row('Origin', 460),
      row('', 230),
      row('Gallery', 3),
      row('origin', 230),
      row('Friends &amp; Enemies', 230),
    ]);
    expect(chapters).toEqual([row('Origin', 460), row('Friends & Enemies', 230)]);
    expect(minutes).toBe(6);
  });

  it('calls a chapter the same thing in an address whichever way it was written', () => {
    expect(slugOf('Powers &amp; Abilities')).toBe('powers-abilities');
    expect(slugOf('Powers & Abilities ')).toBe('powers-abilities');
    expect(slugOf('Hulk&#39;s Incarnations')).toBe(slugOf("Hulk's Incarnations"));
  });

  it('has less to say on the back of a book', () => {
    expect(spineOf('Weapons and Equipment')).toBe('Weapons & Equipment');
    expect(spineOf('Other Media (films)')).toBe('Other Media');
  });

  it('says how long it takes the way anybody would', () => {
    expect([1, 4, 22, 57, 61, 88, 121, 143].map(takes)).toEqual([
      null,
      '4 minutes',
      '20 minutes',
      'About an hour',
      'About an hour',
      'About 1½ hours',
      'About 2 hours',
      'About 2½ hours',
    ]);
  });
});

describe('how thick they are', () => {
  const books = [row('a', 100), row('b', 400), row('c', 25)] as { title: string; words: number }[];

  it('is more for a longer one, and never less than there is room for its name', () => {
    const [a, b, c] = thickness(books, [40, 100], { room: 100, gap: 2 });
    expect(b).toBe(100);
    expect(a).toBeGreaterThan(c);
    expect(c).toBeGreaterThanOrEqual(40);
  });

  it('goes from one end to the other when it nearly does already', () => {
    const wide = thickness(books, [40, 100], { room: 270, gap: 2 });
    expect(wide.reduce((x, y) => x + y, 0) + 4).toBeCloseTo(270);
    // But three books are not pulled right across a desktop.
    expect(thickness(books, [40, 100], { room: 1200, gap: 2 })[1]).toBe(100);
  });
});
