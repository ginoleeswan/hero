import { existsSync } from 'node:fs';
import { circleData as data } from '../../../src/lib/landing/circleData';
import faces from '../../../src/lib/debate/faces.json';
import { TRIM } from '../../../src/lib/debate/painting';
import { hang, isHeld, ourPainting, pictureFor } from '../../../src/lib/landing/frame';
import { FAMILY, FILE, POSTERS, TEAMS, WALL } from '../../../src/lib/landing/show';
import { webLayout } from '../../../src/lib/landing/web';
import { circleOf } from '../../../src/lib/landing/circles';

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
  it('hangs nobody whose painting is held, and only paintings we have', () => {
    for (const { label, all } of WALL) {
      expect(all.length).toBeGreaterThanOrEqual(20);
      expect(new Set(all.map((w) => w.id)).size).toBe(all.length);
      for (const { id } of all) {
        expect({ label, id, held: isHeld(id), copied: copied(id) }).toEqual({
          label,
          id,
          held: false,
          copied: true,
        });
      }
    }
    const others = [FILE.who, FAMILY.top, ...FAMILY.middle, FAMILY.last];
    for (const { id } of others) expect(isHeld(id) || !copied(id)).toBe(false);
  });

  it('has six numbers, two teams and a poster for each place in the fan', () => {
    expect(FILE.stats).toHaveLength(6);
    expect(TEAMS).toHaveLength(2);
    expect(POSTERS).toHaveLength(5);
  });
});

describe('who goes where round somebody', () => {
  it.each([264, 346, 640, 687])('keeps everybody on it and off each other at %i', (width) => {
    for (const id of data.people.keys()) {
      const { seats, tile, frame, height } = webLayout(width, circleOf(data, id)!.groups);
      for (const { x, y } of seats) {
        expect(x - tile / 2).toBeGreaterThanOrEqual(0);
        expect(x + tile / 2).toBeLessThanOrEqual(width);
        expect(y - tile / 2).toBeGreaterThanOrEqual(0);
        expect(y + tile / 2).toBeLessThanOrEqual(height);
        // Never over whoever is in the middle.
        expect(x + tile / 2 <= frame.x || x - tile / 2 >= frame.x + frame.w).toBe(true);
      }
    }
  });
});
