import cutouts from '../../../src/lib/debate/cutouts.json';
import faces from '../../../src/lib/debate/faces.json';
import {
  TRIM,
  framePair,
  leanOf,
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
  const tip = tipOf(seat);
  const lean = leanOf(width, height);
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

  it('runs the edge into the point of the bolt', () => {
    expect(edge(tip.y)).toBeCloseTo(tip.x, 5);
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

// On a phone the picture is taller than the paintings, so that nobody's head fills it.
describe('with room over their heads', () => {
  const [width, height, air] = [390, 445, 89];
  const seat = vsBox(width, 122, height + 16);
  const clear = tipOf(seat).y / height;
  const shift = seamShift(width, height, seat);
  const framed = PAIRS.map((pair) => ({
    pair,
    near: framePair(pair, width, height, shift, clear) as [Frame, Frame],
    far: framePair(pair, width, height, shift, clear, 0, air) as [Frame, Frame],
  }));

  it('still stands everybody on the bottom, and never starts lower than the room it was given', () => {
    for (const f of framed.flatMap(({ far }) => far)) {
      expect(f.top).toBeLessThanOrEqual(air + 0.5);
      expect(f.top + f.height).toBeGreaterThanOrEqual(height - 0.5);
    }
  });

  it('makes nobody bigger, and nearly everybody a good deal smaller', () => {
    const sizes = framed.flatMap(({ near, far }) => far.map((f, i) => f.height / near[i].height));
    expect(Math.max(...sizes)).toBeLessThanOrEqual(1.001);
    expect(sizes.filter((s) => s < 0.86).length / sizes.length).toBeGreaterThan(0.85);
  });

  it('has the figure to lay over the colour above, for everybody there is one of', () => {
    for (const { pair, far } of framed) {
      far.forEach((f, i) => expect(f.figure !== null).toBe(pair[i] in cutouts));
    }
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

describe.each([
  ['desktop', 756, 456, 164, 50],
  ['small laptop', 552, 332, 120, 34],
  ['tablet', 764, 740, 190, 54],
])('two heads coming out of a frame on a %s', (_name, width, height, w, pop) => {
  const seat = vsBox(width, w, height + 20);
  const clear = tipOf(seat).y / height;
  const shift = seamShift(width, height, seat);
  const framed = PAIRS.map((pair) => ({
    pair,
    frames: framePair(pair, width, height, shift, clear, pop) as [Frame, Frame],
  }));
  const all = framed.flatMap(({ pair, frames }) => frames.map((f, i) => ({ id: pair[i], f })));
  const full = (f: Frame) => f.height / (1 - f.trim.y * 2);

  it('lifts out everybody there is a figure of, and nobody else', () => {
    for (const { id, f } of all) expect(f.figure !== null).toBe(id in cutouts);
  });

  it('lays each figure back exactly where it was painted', () => {
    for (const { id, f } of all) {
      if (!f.figure) continue;
      const [, top, , tall] = (cutouts as unknown as Record<string, number[]>)[id];
      const start = f.top - f.trim.y * full(f);
      expect(f.figure.top).toBeCloseTo(start + (top / 1000) * full(f), 3);
      expect(f.figure.height).toBeCloseTo((tall / 1000) * full(f), 3);
    }
  });

  it('still leaves no painting short of the height', () => {
    for (const { f } of all) {
      expect(f.top).toBeLessThanOrEqual(0.5);
      expect(f.top + f.height).toBeGreaterThanOrEqual(height - 0.5);
    }
  });

  // Unless one of them is already as small as covers the height: some were painted
  // with their face low, and the other one's head has to match it. Nor can anybody go
  // up who is already standing on the bottom of the frame.
  it('keeps nearly every chin above the VS', () => {
    const room = framed.filter(({ frames }) => frames.every((f) => f.height > height * 1.02));
    expect(room.length).toBeGreaterThan(0);
    const hidden = room.filter(({ pair, frames }) =>
      frames.some((f, i) => {
        const [, eyes, size] = FACES[pair[i]].map((v) => Number(v) / 1000);
        const chin = f.top + (eyes - f.trim.y + size) * full(f);
        return chin > height * (clear + 0.09) && f.top + f.height > height + 0.5;
      }),
    );
    expect(hidden.length / room.length).toBeLessThan(0.05);
  });
});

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
