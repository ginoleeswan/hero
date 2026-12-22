import { EMBER, lightOf, lightsFor } from '../../../src/lib/debate/light';

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const bright = (hex: string) => rgb(hex).reduce((a, b) => a + b, 0);

describe('the light somebody stands in', () => {
  it('is always a colour, and gets darker on the way out', () => {
    for (const ground of ['#ffffff', '#000000', '#0740ba', '#ffd400', '#c01818', '#1b3884']) {
      const light = lightOf(ground);
      for (const stop of light) expect(stop).toMatch(/^#[0-9a-f]{6}$/);
      const [core, own, deep, last] = light.map(bright);
      expect(core).toBeGreaterThan(own);
      expect(own).toBeGreaterThanOrEqual(deep);
      expect(deep).toBeGreaterThanOrEqual(last - 18);
    }
  });

  it('makes lamplight out of yellow', () => {
    const [r, g, b] = rgb(lightOf('#ffd400')[1]);
    expect(g).toBeLessThan(r * 0.65);
    expect(b).toBeLessThan(g);
  });

  it('puts some sky in a blue with nothing else in it', () => {
    const [, g, b] = rgb(lightOf('#0018ff')[1]);
    expect(g).toBeGreaterThan(b * 0.3);
  });

  it('gives each of them their own when they are different colours', () => {
    expect(lightsFor('#c01818', '#0740ba')).toEqual([lightOf('#c01818'), lightOf('#0740ba')]);
  });

  it('never lights both of them the same', () => {
    for (const [a, b] of [
      ['#0740ba', '#1b3884'],
      ['#c01818', '#d02a10'],
      ['#777777', '#888888'],
    ]) {
      const [x, y] = lightsFor(a, b);
      expect(x).toEqual(lightOf(a));
      expect(y).not.toEqual(lightOf(b));
    }
    expect(lightsFor('#0740ba', '#1b3884')[1]).toEqual(EMBER);
  });
});
