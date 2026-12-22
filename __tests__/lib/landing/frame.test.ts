import { existsSync } from 'node:fs';
import { circleData as data } from '../../../src/lib/landing/circleData';
import faces from '../../../src/lib/debate/faces.json';
import { TRIM } from '../../../src/lib/debate/painting';
import { hang, isHeld, ourPainting, pictureFor } from '../../../src/lib/landing/frame';
import { EVERYONE } from '../../../src/lib/landing/story';
import { FILE, FILMS, TEAMS } from '../../../src/lib/landing/show';

jest.mock('../../../src/lib/supabase', () => ({ supabase: {} }));

const ids = Object.keys(faces);
const copied = (id: string) => existsSync(`public${decodeURIComponent(ourPainting(id))}`);

describe('a painting in a frame', () => {
  it.each([
    [236, 420],
    [152, 203],
    [360, 280],
    [96, 129],
  ])('covers all of it at %i by %i, with the border outside', (w, h) => {
    for (const id of ids) {
      const at = hang(id, w, h)!;
      const face = (faces as unknown as Record<string, number[]>)[id];
      const [x, y] = [(face[5] ?? 0) / 1000 || TRIM.x, (face[6] ?? 0) / 1000 || TRIM.y];
      expect(at.x + at.w * x).toBeLessThanOrEqual(0.01);
      expect(at.y + at.h * y).toBeLessThanOrEqual(0.01);
      expect(at.x + at.w * (1 - x)).toBeGreaterThanOrEqual(w - 0.01);
      expect(at.y + at.h * (1 - y)).toBeGreaterThanOrEqual(h - 0.01);
    }
  });

  it('is our own copy for everybody it does not say otherwise about', () => {
    for (const { id, art } of data.people.values()) {
      const { uri, painted } = pictureFor({ id, art }, 200)!;
      if (isHeld(id)) expect(painted).toBe(false);
      else if (uri.startsWith('/'))
        expect({ id, copied: copied(id) }).toEqual({ id, copied: true });
      else expect(art).not.toBeNull();
    }
    for (const id of ids) expect({ id, copied: copied(id) }).toEqual({ id, copied: true });
  });
});

describe('what the page has to show', () => {
  it('has nobody on the wall whose painting is held', () => {
    expect(EVERYONE.length).toBeGreaterThan(50);
    expect(new Set(EVERYONE.map(([id]) => id)).size).toBe(EVERYONE.length);
    for (const [id] of EVERYONE) expect({ id, held: isHeld(id) }).toEqual({ id, held: false });
  });

  it('has six numbers, two teams and enough posters to go all the way round him', () => {
    expect(FILE.stats).toHaveLength(6);
    expect(TEAMS).toHaveLength(2);
    expect(FILMS.length).toBeGreaterThanOrEqual(6);
  });
});
