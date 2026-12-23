import { BETWEEN, calledOf, lockup, within } from '../../../src/lib/character/names';

describe('what else they are called', () => {
  it('is nothing the page has said already, and nothing twice', () => {
    expect(
      calledOf(
        ['the Bat-Man', 'Matches Malone', 'matches malone', 'Bruce Wayne / Batman', 'the Bat', ''],
        ['Batman', 'Bruce Wayne', null],
      ),
    ).toEqual(['Matches Malone', 'The Bat']);
  });

  it('takes apart two that were run together', () => {
    expect(calledOf(['Erik the RedThe Master of Magnetism'], ['Magneto'])).toEqual([
      'Erik the Red',
      'The Master of Magnetism',
    ]);
  });
});

describe('the poster', () => {
  const measure = (name: string) => name.length * 0.5;
  const across = ({ names, size }: { names: string[]; size: number }) =>
    size * (names.reduce((sum, n) => sum + measure(n), 0) + BETWEEN * (names.length - 1));
  const names = ['Clark Joseph Kent', 'The Man of Steel', 'Big Blue', 'The Metropolis Marvel', 'The Action Ace', 'Kal-El', 'Clark Jerome Kent']; // prettier-ignore

  it.each([
    [350, 68, 22],
    [1184, 88, 34],
  ])('goes right across at %d, in the order they came', (width, most, least) => {
    const lines = lockup(names, { width, measure, most, least });
    expect(lines.flatMap((l) => l.names)).toEqual(names);
    for (const line of lines) {
      expect(line.size).toBeLessThanOrEqual(most);
      expect(line.size).toBeGreaterThanOrEqual(least);
      expect(across(line)).toBeLessThanOrEqual(width);
      expect(across(line)).toBeGreaterThan(width * 0.98);
    }
  });

  it('is as big as it gets when there is only a short one', () => {
    expect(lockup(['Vader'], { width: 350, measure, most: 44, least: 22 })).toEqual([
      { names: ['Vader'], size: 44 },
    ]);
  });

  it('stops where there is no more room, but never before the first of them', () => {
    const lines = [40, 40, 40].map((size) => ({ names: ['a'], size }));
    expect(within(lines, 90, 1.1)).toHaveLength(2);
    expect(within(lines, 10, 1.1)).toHaveLength(1);
    expect(within(lines, 500, 1.1)).toHaveLength(3);
  });
});
