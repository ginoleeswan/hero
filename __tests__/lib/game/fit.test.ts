import {
  fitLine,
  fitNames,
  fitTwoLines,
  flameWidth,
  cardNameSize,
} from '../../../src/lib/game/fit';

describe('fitting names', () => {
  it('knows a wide letter from a narrow one', () => {
    expect(flameWidth('MW')).toBeGreaterThan(flameWidth('il') * 3);
    expect(flameWidth('Ra’s')).toBeGreaterThan(flameWidth('Ras'));
  });

  it('never goes over the size it was given', () => {
    expect(fitLine('Q', 400, 40)).toBe(40);
  });

  it('shrinks to the room there is', () => {
    const size = fitLine('Martian Manhunter', 100, 40);
    expect(flameWidth('Martian Manhunter') * size).toBeLessThanOrEqual(100);
  });

  it('breaks a name where it leaves the shorter long line', () => {
    expect(fitTwoLines('Harley Quinn', 90, 40)).toBeCloseTo(fitLine('Harley', 90, 40), 5);
    expect(fitTwoLines('Colossus', 90, 40)).toBe(fitLine('Colossus', 90, 40));
  });

  it('sets both names at one size, and only breaks the one that needs it', () => {
    const { size, lines } = fitNames(['Cheetah', 'Harley Quinn'], 110, 25);
    expect(size).toBe(25);
    expect(lines).toEqual([1, 2]);
    expect(fitNames(['Cheetah', 'Harley Quinn'], 110, 25, 20).size).toBe(20);
    expect(fitNames(['Cheetah', 'Colossus'], 110, 25, 20).size).toBeGreaterThan(20);
  });
});

it('makes a long word small enough for a third of a phone, and leaves the rest alone', () => {
  expect(cardNameSize('Hulk')).toBe(15);
  expect(cardNameSize('Nightcrawler')).toBeLessThan(15);
  expect(cardNameSize('Nightcrawler')).toBeGreaterThanOrEqual(11);
});
