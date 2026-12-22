import cutouts from '../../../src/lib/debate/cutouts.json';
import faces from '../../../src/lib/debate/faces.json';
import { crownOf, stand } from '../../../src/lib/debate/stand';

const FACES = faces as unknown as Record<string, number[]>;
const CUTOUTS = cutouts as unknown as Record<string, number[]>;
const at = { x: 500, y: 300, size: 200 };
const everybody = Object.keys(CUTOUTS).filter((id) => stand(id, { ...at, looks: 'right' }));

/** Where the nose, the eyes and the size of the head end up. */
function face(id: string, looks: 'left' | 'right') {
  const spot = stand(id, { ...at, looks })!;
  const [f, c] = [FACES[id], CUTOUTS[id]];
  const nose = ((f[0] < 0 ? 1000 + f[0] : f[0]) - (f[0] < 0 ? 1000 - c[0] - c[2] : c[0])) / c[2];
  return {
    nose: spot.x + (looks === 'right' ? nose : 1 - nose) * spot.w,
    eyes: spot.y + ((f[1] - c[1]) / c[3]) * spot.h,
    head: (f[2] / c[3]) * spot.h,
  };
}

describe('standing somebody up', () => {
  it('can do it for nearly everybody who has been cut out', () => {
    expect(everybody.length).toBeGreaterThan(450);
    expect(stand('nobody', { ...at, looks: 'right' })).toBeNull();
  });

  it.each(['left', 'right'] as const)(
    'puts every nose, eye and head where asked, looking %s',
    (looks) => {
      for (const id of everybody) {
        const f = face(id, looks);
        expect(f.nose).toBeCloseTo(at.x, 3);
        expect(f.eyes).toBeCloseTo(at.y, 3);
        expect(f.head).toBeCloseTo(at.size, 3);
      }
    },
  );

  it('turns round only whoever was painted the other way', () => {
    for (const id of everybody) {
      const left = FACES[id][0] < 0;
      expect(stand(id, { ...at, looks: 'right' })!.flip).toBe(left);
      expect(stand(id, { ...at, looks: 'left' })!.flip).toBe(!left);
    }
  });

  it('knows whose hair goes up a long way', () => {
    expect(crownOf('289')).toBeGreaterThan(1.8); // Goku
    expect(crownOf('69')).toBe(1.2); // Batman, and anybody nobody has measured
  });
});
