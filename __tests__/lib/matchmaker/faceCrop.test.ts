import { faceCrop, groundOf } from '../../../src/lib/matchmaker/faceCrop';
import cutouts from '../../../src/lib/debate/cutouts.json';
import faces from '../../../src/lib/debate/faces.json';
import { figureOf } from '../../../src/lib/game/figures';

const CUTS = cutouts as unknown as Record<string, number[] | undefined>;
const people = Object.entries(faces as unknown as Record<string, (number | string)[]>).map(
  ([id, [at, eyes, size]]) => ({
    id,
    mirror: Number(at) < 0,
    nose: Number(at) < 0 ? 1 + Number(at) / 1000 : Number(at) / 1000,
    eyes: Number(eyes) / 1000,
    size: Number(size) / 1000,
  }),
);
const drawn = people.filter(({ id }) => figureOf(id) && CUTS[id]);

/** Where the eyes, the end of the nose and the edges end up, as shares of the card. */
function placed({ id, mirror, nose, eyes }: (typeof people)[number], w: number, h: number) {
  const crop = faceCrop(id, w, h);
  if (!crop) throw new Error(`${id} has no crop`);
  const [left, top, across, down] =
    crop.art === 'figure' && CUTS[id] ? CUTS[id].map((v) => v / 1000) : [0, 0, 1, 1];
  const from = mirror ? 1 - left - across : left;
  return {
    crop,
    eyes: (crop.y + ((eyes - top) / down) * crop.h) / h,
    nose: (crop.x + ((nose - from) / across) * crop.w) / w,
    bottom: (crop.y + crop.h) / h,
    top: crop.y / h,
    left: crop.x / w,
    right: (crop.x + crop.w) / w,
  };
}

describe('faceCrop', () => {
  it('has plenty of people to go on', () => {
    expect(drawn.length).toBeGreaterThan(200);
  });

  it('puts nearly every pair of eyes on the same line, and none far off it', () => {
    const lines = drawn.map((p) => placed(p, 82, 82).eyes);
    for (const line of lines) {
      expect(line).toBeGreaterThan(0.38);
      expect(line).toBeLessThan(0.7);
    }
    const near = lines.filter((line) => line > 0.46 && line < 0.53);
    expect(near.length / lines.length).toBeGreaterThan(0.85);
  });

  it('cuts nothing off the end of a nose or the top of a hat', () => {
    const cut = drawn.filter((p) => {
      const at = placed(p, 82, 82);
      return at.nose > 0.87 || at.top < -0.011;
    });
    expect(cut.map((p) => p.id)).toEqual([]);
  });

  it('stands everybody on the bottom of the card, whatever its shape', () => {
    for (const [w, h] of [
      [82, 82],
      [60, 92],
      [180, 108],
    ]) {
      const floating = drawn.filter((p) => placed(p, w, h).bottom < 0.97);
      expect(floating.map((p) => p.id)).toEqual([]);
    }
  });

  it('fills the card with painting when that is all there is', () => {
    for (const p of people.slice(0, 80)) {
      const crop = faceCrop(p.id, 82, 82, false);
      if (!crop) throw new Error(p.id);
      expect(crop.art).toBe('painting');
      expect(crop.x).toBeLessThanOrEqual(0.01);
      expect(crop.y).toBeLessThanOrEqual(0.01);
      expect(crop.x + crop.w).toBeGreaterThanOrEqual(81.99);
      expect(crop.y + crop.h).toBeGreaterThanOrEqual(81.99);
    }
  });

  it('scales with the card', () => {
    const { id } = drawn[0];
    const [small, large] = [faceCrop(id, 82, 82), faceCrop(id, 164, 164)];
    expect(large?.w).toBeCloseTo((small?.w ?? 0) * 2);
    expect(large?.y).toBeCloseTo((small?.y ?? 0) * 2);
  });

  it('says so when nobody has measured them', () => {
    expect(faceCrop('nobody', 82, 82)).toBeNull();
    expect(groundOf('nobody')).toBeNull();
    expect(groundOf(drawn[0].id)).toMatch(/^#/);
  });
});
