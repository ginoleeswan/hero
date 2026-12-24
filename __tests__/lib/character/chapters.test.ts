import {
  contentsOf,
  peeking,
  shortSet,
  slugOf,
  spineOf,
  takes,
  thickness,
} from '../../../src/lib/character/chapters';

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

describe('how a set of them sits on the shelf', () => {
  const story = (n: number, words = 900) =>
    Array.from({ length: n }, (_, i) => ({ title: `${i}`, words }));

  it('goes next to the words when it would leave half of the shelf empty', () => {
    expect(shortSet(story(4), 1184)).toBe(600);
    expect(shortSet(story(9), 1184)).toBeNull();
  });

  it('never ends a book right where the screen does, or it looks like the last one', () => {
    const near = (widths: number[]) => {
      let at = 0;
      return Math.min(...widths.map((w) => Math.abs((at += w) - 370)));
    };
    const widths = Array.from({ length: 8 }, () => 74);
    expect(near(widths)).toBe(0);
    expect(near(peeking(widths, 370))).toBeGreaterThan(14);
  });

  it('leaves them alone when all of them show', () => {
    expect(peeking([100, 100], 200)).toEqual([100, 100]);
  });
});
