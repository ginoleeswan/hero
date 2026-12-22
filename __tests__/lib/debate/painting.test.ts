import faces from '../../../src/lib/debate/faces.json';
import {
  TRIM,
  framePair,
  leanOf,
  boltOf,
  seamShift,
  tipOf,
  vsBox,
  type Frame,
} from '../../../src/lib/debate/painting';

type Row = [number, number, number, number, string, number?, number?];
const FACES = faces as unknown as Record<string, Row>;
const ids = Object.keys(FACES);
const PAIRS = ids.map((id, i) => [id, ids[(i * 7 + 3) % ids.length]] as [string, string]);
const PANELS: [string, number, number, number][] = [
  ['phone', 390, 445, 122],
  ['small phone', 320, 300, 92],
  ['tablet', 712, 720, 190],
  ['desktop', 680, 410, 148],
];

describe.each(PANELS)('two paintings on a %s', (_name, width, height, w) => {
  const seat = vsBox(width, w, height + 16);
  const lean = leanOf(width, height);
  const tip = tipOf(seat, lean / height);
  const shift = seamShift(width, height, seat);
  /** The edge between them, this far down. */
  const edge = (y: number) => width / 2 + shift + lean * (0.5 - y / height);
  const framed = PAIRS.map((pair) => ({
    pair,
    frames: framePair(pair, width, height, shift, tip.y / height) as [Frame, Frame],
  }));
  /** Where on the painting's own scale something is, once framed. */
  const full = (f: Frame) => f.height / (1 - f.trim.y * 2);
  const face = (id: string, f: Frame) => {
    const [at, eyes, size, shape] = FACES[id].slice(0, 4).map((v) => Number(v) / 1000);
    const nose = at < 0 ? 1 + at : at;
    return {
      head: size * full(f),
      eyes: f.top + (eyes - f.trim.y) * full(f),
      /** Back from the shared side of its own space. */
      nose: f.inset + (1 - nose - f.trim.x) * shape * full(f),
    };
  };

  it('is one straight line through the edge and the VS', () => {
    const { top, bottom } = boltOf(seat, lean / height);
    expect(edge(top.y)).toBeCloseTo(top.x, 5);
    expect(edge(bottom.y)).toBeCloseTo(bottom.x, 5);
  });

  it('leaves no painting short of the height', () => {
    for (const { frames } of framed) {
      for (const f of frames) {
        expect(f.top).toBeLessThanOrEqual(0.5);
        expect(f.top + f.height).toBeGreaterThanOrEqual(height - 0.5);
      }
    }
  });

  it('keeps every nose the same way back from the edge', () => {
    for (const { pair, frames } of framed) {
      const [a, b] = pair.map((id, i) => face(id, frames[i]).nose - lean / 2);
      expect(a).toBeCloseTo(b, 5);
      expect(a).toBeGreaterThanOrEqual(9.5);
    }
  });

  it('makes the heads the same size, short of enlarging one past recognition', () => {
    const uneven = framed.filter(({ pair, frames }) => {
      const [a, b] = pair.map((id, i) => face(id, frames[i]).head);
      return Math.max(a, b) / Math.min(a, b) > 1.02;
    });
    expect(uneven.length / framed.length).toBeLessThan(0.1);
  });

  // Exactly level where both have the room. A tall crop of a low face has not.
  it('puts the eyes level, or near it', () => {
    const off = framed.filter(({ pair, frames }) => {
      const [a, b] = pair.map((id, i) => face(id, frames[i]).eyes);
      return Math.abs(a - b) > height * 0.09;
    });
    expect(off.length / framed.length).toBeLessThan(0.1);
  });
});

describe('framing', () => {
  it('leaves somebody it has never seen to fill the space', () => {
    const [a, b] = framePair([ids[0], 'nobody'], 390, 445, 20, 0.8);
    expect(a).not.toBeNull();
    expect(b).toBeNull();
  });

  it('does not move the edge when there is no VS', () => {
    expect(seamShift(390, 445, null)).toBe(0);
  });

  it('never trims less than the usual, and never a tenth more than the white', () => {
    for (const [, , , , , x, y] of Object.values(FACES)) {
      if (x === undefined || y === undefined) continue;
      expect(x).toBeGreaterThanOrEqual(TRIM.x * 1000);
      expect(y).toBeGreaterThanOrEqual(TRIM.y * 1000);
      expect(Math.max(x, y)).toBeLessThan(140);
    }
  });
});

// The line on the stage carries on out of both ends of the one in the VS, so it has to know where they are.
it.each([60, 122, 240])(
  'has the two ends of the line in a %s wide VS straight across its middle',
  (w) => {
    const seat = vsBox(390, w, 300);
    const { top, bottom } = boltOf(seat);
    expect((top.x + bottom.x) / 2).toBeCloseTo(seat.x + seat.w / 2, 5);
    expect((top.y + bottom.y) / 2).toBeCloseTo(seat.y + seat.h / 2, 5);
    expect(top.x).toBeGreaterThan(bottom.x);
    expect(Math.hypot(top.x - tipOf(seat).x, top.y - tipOf(seat).y)).toBeLessThan(w * 0.03);
  },
);

describe('somebody painted facing the other way', () => {
  it('is turned to face whoever they are up against', () => {
    const away = ids.filter((id) => FACES[id][0] < 0);
    expect(away.length).toBeGreaterThan(0);
    for (const id of ids) {
      const [a] = framePair([id, ids[0]], 390, 445, 20, 0.8);
      expect(a?.leftward).toBe(away.includes(id));
    }
  });
});
