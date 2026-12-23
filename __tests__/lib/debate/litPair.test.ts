import { litPair } from '../../../src/lib/debate/litPair';
import { topOf } from '../../../src/lib/debate/stand';
import { stands } from '../../../src/lib/debate/stands';
import cutouts from '../../../src/lib/debate/cutouts.json';

const CARD = { width: 264, height: 195 };
const EVERYBODY = Object.keys(cutouts).filter(stands);

describe('two people on a card', () => {
  it.each([CARD, { width: 300, height: 222 }, { width: 660, height: 330 }])(
    'keeps every hat, ear and chin inside $width by $height',
    (size) => {
      const out = EVERYBODY.filter((id) => {
        const pair = litPair(id, '69', size);
        if (!pair) return true;
        // Two heads is as much room as anybody is given. The very tallest fade out there.
        const top = pair.eyes - pair.heads[0] * topOf(id);
        return top < -0.01 || pair.eyes + pair.heads[0] * 0.95 > size.height;
      });
      expect(out).toEqual([]);
    },
  );

  it('has their heads the same size, with their eyes on one line', () => {
    const pair = litPair('69', '370', CARD);
    expect(pair?.heads[0]).toBe(pair?.heads[1]);
  });

  it('matches from one card to the next, unless somebody is very tall', () => {
    const heads = (a: string, b: string) => litPair(a, b, CARD)?.heads[0];
    expect(heads('69', '370')).toBe(heads('620', '423'));
    expect(heads('659', '69')).toBeLessThan(heads('69', '370') ?? 0);
  });

  it('makes the first one small when it is an underdog', () => {
    const pair = litPair('729', '655', { ...CARD, small: true });
    expect(pair?.heads[0]).toBeLessThan((pair?.heads[1] ?? 0) * 0.7);
  });

  it('says so when somebody has not been cut out', () => {
    expect(litPair('69', 'not-a-hero', CARD)).toBeNull();
  });
});
