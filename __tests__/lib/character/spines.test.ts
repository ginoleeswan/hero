import shorn from '../../../src/lib/debate/shorn.json';
import { across, castOf, offSeam, snapped, titled } from '../../../src/lib/character/spines';
import type { Group } from '../../../src/lib/character/circle';

const BATMAN = '69';
const VADER = '208';
const SUPERMAN = '644';
const WONDER_WOMAN = '720';
const JOKER = '370';
const LEX = '405';
const ALFRED = '17';
const NOBODY = 'nobody-at-all';

const person = (id: string, publisher = 'DC Comics') => ({ id, name: id, publisher });
const group = (key: string, ids: string[], publisher?: string) =>
  ({ key, label: key, people: ids.map((id) => person(id, publisher)) }) as unknown as Group;
const none = new Set<string>();
const books = (n: number, w: number) => Array.from({ length: n }, () => w);

describe('castOf', () => {
  it('has whoever is with them on one side and whoever is not on the other', () => {
    const cast = castOf(
      { id: BATMAN, publisher: 'DC Comics' },
      [group('enemy', [LEX]), group('ally', [ALFRED])],
      none,
    );
    expect(cast).toEqual({ with: [ALFRED], against: [LEX] });
  });

  it('leaves out anybody from somewhere else', () => {
    const cast = castOf(
      { id: VADER, publisher: 'Star Wars' },
      [group('enemy', [BATMAN, SUPERMAN])],
      none,
    );
    expect(cast.against).toEqual([]);
  });

  it('leaves out whoever cannot be painted, whose head is cut off, and themselves', () => {
    expect(WONDER_WOMAN in shorn).toBe(true);
    const cast = castOf(
      { id: BATMAN, publisher: 'DC Comics' },
      [group('ally', [NOBODY, WONDER_WOMAN, BATMAN, ALFRED])],
      none,
    );
    expect(cast.with).toEqual([ALFRED]);
  });

  it('has nobody on it twice', () => {
    const cast = castOf(
      { id: BATMAN, publisher: 'DC Comics' },
      [group('enemy', [LEX]), group('ally', [LEX, ALFRED]), group('teammate', [ALFRED])],
      none,
    );
    expect([...cast.with, ...cast.against].sort()).toEqual([ALFRED, LEX].sort());
  });
});

describe('across', () => {
  const cast = { with: [ALFRED], against: [LEX] };
  const set = { widths: books(10, 118), art: 226, room: 1184 };

  it('has nothing for whoever has no painting', () => {
    expect(across(NOBODY, cast, set)).toBeNull();
  });

  it('puts them in the middle, with a friend behind them and an enemy in front', () => {
    const seats = across(BATMAN, cast, set)?.seats ?? [];
    const middle = (id: string) => {
      const { spot } = seats.find((s) => s.id === id) ?? { spot: { x: NaN, w: NaN } };
      return spot.x + spot.w / 2;
    };
    expect(seats[0].id).toBe(BATMAN);
    expect(Math.abs(middle(BATMAN) - 590)).toBeLessThan(120);
    expect(middle(ALFRED)).toBeLessThan(middle(BATMAN));
    expect(middle(LEX)).toBeGreaterThan(middle(BATMAN));
  });

  it('starts with them where only some of the set shows, and has the rest further along', () => {
    const phone = { widths: books(10, 80), art: 190, room: 350 };
    const [first, next] = across(BATMAN, cast, phone)?.seats ?? [];
    expect(first.id).toBe(BATMAN);
    expect(first.spot.x + first.spot.w / 2).toBeLessThan(350);
    expect(next.id).toBe(LEX);
    expect(next.spot.x).toBeGreaterThan(first.spot.x);
  });

  it('lets the first book cut off a painting that is cut off anyway', () => {
    for (const id of [WONDER_WOMAN, JOKER]) {
      const seat = across(id, { with: [], against: [] }, set)?.seats[0];
      expect(seat?.spot.x).toBeLessThanOrEqual(0);
      // And no more of it than there has to be.
      expect(seat?.spot.x).toBeGreaterThan(-60);
    }
  });
});

describe('offSeam', () => {
  it('leaves an eye alone that is on a book already', () => {
    expect(offSeam(50, [0, 100], 60)).toBeCloseTo(0);
  });

  it('moves it off the end of one, and no further than it has to', () => {
    const by = offSeam(100, [0, 100, 200], 60);
    expect(Math.abs(by)).toBeGreaterThanOrEqual(11.9);
    expect(Math.abs(by)).toBeLessThan(20);
  });

  it('only goes the way it can', () => {
    expect(offSeam(100, [0, 100, 200], 60, [-1])).toBeLessThan(0);
  });
});

describe('snapped', () => {
  it('has whole pixels, and is as long as it was', () => {
    const widths = [83.4, 91.7, 60.2, 77.9];
    const px = snapped(widths);
    expect(px.every(Number.isInteger)).toBe(true);
    expect(px.reduce((a, b) => a + b, 0)).toBe(Math.round(83.4 + 91.7 + 60.2 + 77.9));
  });
});

describe('titled', () => {
  const measure = (text: string) => text.length * 0.6;

  it('says it on one line when there is room', () => {
    expect(titled('Origin', { long: 120, across: 60, most: 20, measure })).toEqual({
      lines: ['Origin'],
      size: 20,
    });
  });

  it('breaks it where that makes it biggest, and keeps every word', () => {
    const { lines, size } = titled('Major Story Arcs', {
      long: 90,
      across: 120,
      most: 28,
      measure,
    });
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(' ')).toBe('Major Story Arcs');
    expect(Math.max(...lines.map(measure)) * size).toBeLessThanOrEqual(90.01);
  });
});
