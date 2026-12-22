import faces from '../../../src/lib/debate/faces.json';
import cutouts from '../../../src/lib/debate/cutouts.json';
import {
  benchOf,
  deepOf,
  FAMOUS_STARS,
  groundOf,
  panelArt,
  starSpot,
  titleSpot,
  wordsOn,
  woven,
} from '../../../src/lib/profile/star';

const who = (id: string) => ({ id, name: id });

describe('benchOf', () => {
  it('is never a short line', () => expect(benchOf([], null)).toHaveLength(8));
  it('has yours first, once each', () => {
    const line = benchOf([who('x'), FAMOUS_STARS[0], who('x')], null);
    expect(line.slice(0, 2).map((s) => s.id)).toEqual(['x', FAMOUS_STARS[0].id]);
    expect(new Set(line.map((s) => s.id)).size).toBe(line.length);
  });
  it('does not move anybody when one of them is picked', () => {
    const line = benchOf([], null);
    expect(benchOf([], line[4])).toEqual(line);
  });
  it('has room for somebody from outside it', () => {
    expect(benchOf([], who('new'))[0].id).toBe('new');
  });
});

describe('titleSpot', () => {
  const at = { width: 340, top: 70, largest: 118, worth: 1.15 };
  it('breaks a name in two only when that makes it larger', () => {
    expect(titleSpot('Gino', at).lines).toEqual(['Gino']);
    expect(titleSpot('Alexandra Konstantinidis', at).lines).toEqual([
      'Alexandra',
      'Konstantinidis',
    ]);
  });
  it('fits, whatever they are called', () => {
    for (const name of ['A', 'sam.taylor.the.third.91', 'Maya Okafor-Lindqvist']) {
      const spot = titleSpot(name, at);
      expect(spot.size).toBeGreaterThanOrEqual(30);
      expect(spot.size).toBeLessThanOrEqual(118);
      expect(spot.lineHeight).toBeGreaterThanOrEqual(spot.size * 1.22 - 1);
    }
  });
});

it('puts letters that need their lower part in front, and loses none', () => {
  expect(woven('maya')).toEqual([
    { text: 'ma', front: false },
    { text: 'y', front: true },
    { text: 'a', front: false },
  ]);
  expect(woven('Gino')).toEqual([{ text: 'Gino', front: false }]);
  expect(woven('Zoë Quigley').map((p) => p.text).join('')).toBe('Zoë Quigley'); // prettier-ignore
});

it('keeps what is under a name clear of its tails', () => {
  const at = { width: 1300, top: 70, largest: 240, worth: 1.7 };
  const [plain, tailed] = ['Gino', 'Greg'].map((n) => titleSpot(n, at));
  expect(plain.foot).toBe(plain.base);
  expect(tailed.foot).toBeGreaterThan(tailed.base + tailed.size * 0.2);
});

describe('starSpot', () => {
  const FACES = faces as unknown as Record<string, number[]>;
  const everybody = Object.keys(FACES).filter((id) => id in cutouts);
  const noseOf = (id: string, at: ReturnType<typeof starSpot>) => {
    const face = FACES[id][0] / 1000;
    return at.painting.x + (face < 0 ? 1 + face : face) * at.painting.w;
  };

  // Seven in eight have no back to their head, so nobody may be able to see that.
  it.each([320, 390, 430])('fills a %spx phone from edge to edge with every painting', (width) => {
    const crown = 150;
    const tall = width * 1.2;
    for (const id of everybody) {
      const at = starSpot(id, { width, crown, tall, fill: true });
      expect(at.painting.x).toBeLessThan(0);
      expect(at.painting.x + at.painting.w).toBeGreaterThan(width);
      if (at.figure) expect(at.figure.y).toBeCloseTo(crown, 0);
      expect(at.foot).toBeGreaterThan(crown + tall * 0.95);
      expect(noseOf(id, at)).toBeLessThan(width + 6);
    }
  });
  it('stands them against the left of anything wider', () => {
    for (const id of everybody) {
      const at = starSpot(id, { width: 1440, crown: 80, tall: 576, fill: false });
      expect(at.painting.x).toBeLessThan(0);
      expect(at.painting.x + at.painting.w).toBeLessThan(1440 / 2);
      expect(at.painting.y + at.painting.h * 0.87).toBeCloseTo(80 + 576, 0);
    }
  });
});

it('has words that can be read on any painting', () => {
  expect(wordsOn('#fbd102')).toBe('#0b1820');
  expect(wordsOn('#0740ba')).toBe('#f5ebdc');
  for (const star of [...FAMOUS_STARS, who('nobody')]) {
    expect(deepOf(groundOf(star.id))).toMatch(/^#[0-9a-f]{6}$/i);
  }
});

it('hangs a painting over every side of its panel', () => {
  for (const star of [...FAMOUS_STARS, who('nobody')]) {
    const art = panelArt(star.id, 200);
    expect(art.left).toBeLessThan(0);
    expect(art.top).toBeLessThan(0);
    expect(art.left + art.width).toBeGreaterThan(200);
  }
});
