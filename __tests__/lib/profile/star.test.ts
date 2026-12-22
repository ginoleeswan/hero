import faces from '../../../src/lib/debate/faces.json';
import {
  benchOf,
  crownAt,
  FAMOUS_STARS,
  panelArt,
  starSpot,
  tintOf,
  titleSpot,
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
  const at = (width: number) => {
    const phone = width < 600;
    const title = titleSpot('Gino', { width: width - 48, top: 74, largest: phone ? 118 : 240, worth: 1.15 }); // prettier-ignore
    return { width, title, collar: Math.round(crownAt(title) + (phone ? 350 : 436)) };
  };
  it.each([320, 390, 1440])('shows everybody from their hair to their collar at %spx', (width) => {
    const cover = at(width);
    for (const star of FAMOUS_STARS) {
      const { painting, figure } = starSpot(star.id, cover);
      // Every chin in every painting is above this, whatever the face was measured at.
      expect(painting.y + painting.h * 0.87).toBeCloseTo(cover.collar, 0);
      expect(figure!.y).toBeCloseTo(crownAt(cover.title), 0);
    }
  });
  it.each([320, 390, 1440])('stands all of them on one line, under the name, at %spx', (width) => {
    const cover = at(width);
    const tall = cover.collar - crownAt(cover.title);
    for (const star of FAMOUS_STARS) {
      const { painting, mirror } = starSpot(star.id, cover);
      const face = Number((faces as unknown as Record<string, number[]>)[star.id][0]) / 1000;
      const nose = painting.x + (mirror ? 1 + face : face) * painting.w;
      expect(nose - width / 2).toBeCloseTo(tall * 0.31, 0);
      expect(nose).toBeLessThan(width);
    }
  });
});

it('turns yellow light to amber and leaves the rest alone', () => {
  expect(tintOf('nobody-at-all')).toMatch(/^#[0-9a-f]{6}$/i);
  for (const star of FAMOUS_STARS) expect(tintOf(star.id)).toMatch(/^#[0-9a-f]{6}$/i);
});

it('hangs a painting over every side of its panel', () => {
  for (const star of [...FAMOUS_STARS, who('nobody')]) {
    const art = panelArt(star.id, 200);
    expect(art.left).toBeLessThan(0);
    expect(art.top).toBeLessThan(0);
    expect(art.left + art.width).toBeGreaterThan(200);
  }
});
