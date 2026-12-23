import { litPair } from '../../../src/lib/debate/litPair';
import { atSide, backOf, frontOf, topOf, whole } from '../../../src/lib/debate/stand';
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

describe('two people standing up out of a window', () => {
  const SIZES = [
    { width: 160, height: 121, sill: 27 },
    { width: 216, height: 164, sill: 37 },
    { width: 340, height: 258, sill: 58 },
  ];

  it.each(SIZES)('cuts nobody off where there is nothing behind them: $width wide', (size) => {
    const wrong = EVERYBODY.filter((id) => {
      const pair = litPair(id, '69', size);
      if (!pair) return true;
      const { spots, out, heads, eyes } = pair;
      if (!out[0]) return false;
      // Whoever is up over the top of it has all of the back of their head, and no straight edge.
      const behind = size.width / 2 - heads[0] * (frontOf(id) + backOf(id));
      return spots[0].cut || behind < 0 || eyes < heads[0] * Math.min(1.2, topOf(id));
    });
    expect(wrong).toEqual([]);
  });

  it.each(SIZES)('keeps every chin inside it: $width wide', (size) => {
    const wrong = EVERYBODY.filter((id) => {
      const pair = litPair(id, '69', size);
      return !pair || pair.eyes + pair.heads[0] * 0.75 > size.height;
    });
    expect(wrong).toEqual([]);
  });

  it('only shows somebody through it when their painting stopped at the top of their head', () => {
    const [left] = litPair('370', '69', SIZES[1])?.out ?? [];
    expect(left).toBe(whole('370'));
    expect(whole('69')).toBe(true);
  });

  it('puts where a painting stopped at the side, unless it is a long way short', () => {
    const spot = { x: 5, y: 0, w: 80, h: 80, flip: false, cut: true, capped: false };
    expect(atSide(spot as never, 100, 'right')).toMatchObject({ x: 0, cut: false });
    expect(atSide({ ...spot, x: 30 } as never, 100, 'right')).toMatchObject({ x: 30, cut: true });
    expect(atSide({ ...spot, x: 18 } as never, 100, 'left')).toMatchObject({ x: 20, cut: false });
  });
});
