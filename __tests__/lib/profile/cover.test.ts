import {
  coverLayout,
  coverRoom,
  holdInside,
  parsePlacements,
  place,
  type CoverBox,
} from '../../../src/lib/profile/cover';

const COVERS: [string, CoverBox][] = [
  ['small phone', { w: 320, h: 330, top: 80, bottom: 61 }],
  ['phone', { w: 390, h: 350, top: 81, bottom: 17 }],
  ['tablet', { w: 820, h: 400, top: 84, bottom: 20 }],
  ['desktop', { w: 1440, h: 400, top: 84, bottom: 20 }],
];

describe.each(COVERS)('the line-up on a %s', (_name, box) => {
  const counts = Array.from({ length: coverRoom(box.w) }, (_, i) => i + 1);

  it('keeps every sticker inside, however many there are', () => {
    for (const n of counts) {
      const { size, spots } = coverLayout(n, box);
      expect(spots).toHaveLength(n);
      for (const spot of spots) {
        expect(spot.x - size / 2).toBeGreaterThanOrEqual(0);
        expect(spot.x + size / 2).toBeLessThanOrEqual(box.w);
        // The art is smaller than its square, so a sliver over is still clear.
        expect(spot.y - size / 2).toBeGreaterThanOrEqual(box.top - size * 0.03);
        expect(spot.y + size / 2).toBeLessThanOrEqual(box.h - box.bottom + size * 0.03);
      }
    }
  });

  it('balances about the middle of the cover', () => {
    for (const n of counts) {
      const { spots } = coverLayout(n, box);
      const left = Math.min(...spots.map((s) => s.x));
      const right = Math.max(...spots.map((s) => s.x));
      expect((left + right) / 2).toBeCloseTo(box.w / 2, 5);
    }
  });

  it('never shrinks them past the point of being a face', () => {
    for (const n of counts) expect(coverLayout(n, box).size).toBeGreaterThanOrEqual(72);
  });
});

it('has nothing to lay out for nobody', () => {
  expect(coverLayout(0, COVERS[0][1])).toEqual({ size: 0, spots: [] });
});

it('keeps a dragged sticker where a finger can get it back', () => {
  const box = COVERS[1][1];
  expect(holdInside(-500, -500, 100, box)).toEqual({ x: 30, y: box.top + 40 });
  expect(holdInside(5000, 5000, 100, box)).toEqual({ x: box.w - 30, y: box.h - 30 });
  expect(holdInside(200, 200, 100, box)).toEqual({ x: 200, y: 200 });
});

it('puts the last one moved on top', () => {
  const one = place({}, 'a', { x: 0.1, y: 0.2 });
  const two = place(one, 'b', { x: 0.3, y: 0.4 });
  const again = place(two, 'a', { x: 0.5, y: 0.6 });
  expect(again.a).toEqual({ x: 0.5, y: 0.6, z: 3 });
  expect(again.b.z).toBe(2);
});

it('drops anything saved that it cannot read', () => {
  const good = { x: 0.5, y: 0.5, z: 1 };
  expect(parsePlacements(JSON.stringify({ a: good, b: { x: 'no' }, c: null }))).toEqual({
    a: good,
  });
  expect(parsePlacements('{oops')).toEqual({});
  expect(parsePlacements(null)).toEqual({});
});
