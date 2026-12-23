import { openingOf } from '../../../src/lib/character/opening';

const NAMES = ['Batman', 'Professor Simon Barsinister', 'First Born Of The Neverending'];
const SCREENS = [
  [320, 568],
  [390, 844],
  [430, 932],
  [820, 1180],
  [1024, 768],
  [1440, 900],
  [2560, 1300],
];

describe('openingOf', () => {
  it.each(SCREENS)('always has something of the page to see under it at %dx%d', (width, height) => {
    for (const name of NAMES) {
      const at = openingOf(name, { width, height, top: 64 });
      expect(at.height).toBeLessThan(height);
      expect(at.name.lines.length).toBeGreaterThan(0);
      expect(at.name.lines.length).toBeLessThan(4);
    }
  });
  it.each(SCREENS)('keeps the words off the edge of the screen at %dx%d', (width, height) => {
    for (const name of NAMES) {
      const at = openingOf(name, { width, height, top: 64 });
      expect(at.edge).toBeGreaterThanOrEqual(20);
      expect(at.edge + at.room).toBeLessThanOrEqual(width - 20);
    }
  });
});
