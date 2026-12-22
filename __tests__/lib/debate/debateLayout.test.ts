import { debateLayout, type DebateLayout } from '../../../src/lib/debate/debateLayout';
import type { Box } from '../../../src/lib/game/packetLayout';

const SCREENS: [string, number, number, number][] = [
  ['small phone', 320, 568, 64],
  ['phone in Safari', 390, 664, 64],
  ['phone', 390, 844, 64],
  ['app on a phone', 402, 874, 62],
  ['large phone', 430, 932, 64],
  ['tablet', 768, 1024, 64],
  ['tablet on its side', 1024, 768, 64],
  ['laptop', 1280, 680, 64],
  ['desktop', 1440, 900, 64],
  ['big desktop', 1920, 1080, 64],
];
const SPLITS: [number, number][] = [
  [0, 0],
  [6, 0],
  [0, 6],
  [3, 3],
  [4, 2],
  [1, 5],
  [2, 2],
];
const SHAPES: [number, number][] = [
  [0.7, 0.7],
  [0.52, 0.95],
  [1.1, 0.6],
];

const apart = (a: Box, b: Box) =>
  a.x + a.w <= b.x + 0.5 ||
  b.x + b.w <= a.x + 0.5 ||
  a.y + a.h <= b.y + 0.5 ||
  b.y + b.h <= a.y + 0.5;
const middle = (b: Box) => b.x + b.w / 2;

describe.each(SCREENS)('the debate on a %s', (_name, width, height, top) => {
  const all: DebateLayout[] = SHAPES.flatMap((shapes) =>
    SPLITS.map((wins) => debateLayout({ width, height, top, shapes, tests: 6, wins })),
  );

  it('keeps everything on the stage', () => {
    for (const l of all) {
      for (const b of [...l.shots, ...l.names, ...l.row, ...l.won.flat(), l.title, l.foot]) {
        expect(b.x).toBeGreaterThanOrEqual(-0.5);
        expect(b.x + b.w).toBeLessThanOrEqual(width + 0.5);
        expect(b.y).toBeGreaterThanOrEqual(top);
        expect(b.y + b.h).toBeLessThanOrEqual(l.height + 0.5);
      }
    }
  });

  it('stands the two of them equally far from the centre line, on one floor', () => {
    for (const { shots } of all) {
      const [a, b] = shots;
      expect(width / 2 - (a.x + a.w)).toBeCloseTo(b.x - width / 2, 5);
      expect(a.y + a.h).toBeCloseTo(b.y + b.h, 5);
    }
  });

  it('centres the row of tests and the button', () => {
    for (const { row, foot } of all) {
      expect((row[0].x + row[5].x + row[5].w) / 2).toBeCloseTo(width / 2, 5);
      expect(middle(foot)).toBeCloseTo(width / 2, 5);
    }
  });

  it('never puts one thing on top of another', () => {
    for (const l of all) {
      const before = [l.title, l.line, ...l.shots, ...l.names, ...l.row];
      const after = [l.title, l.line, ...l.shots, ...l.names, ...l.won.flat(), l.foot];
      for (const set of [before, after]) {
        set.forEach((a, i) => set.slice(i + 1).forEach((b) => expect(apart(a, b)).toBe(true)));
      }
    }
  });

  it('mirrors what each side wins', () => {
    const l = debateLayout({ width, height, top, shapes: [0.7, 0.7], tests: 6, wins: [3, 3] });
    l.won[0].forEach((_, i) => {
      // Both read left to right, so the mirror of a row is the row, not each cell.
      const row = Math.floor(i / 3) * 3;
      const [a, b] = l.wide ? [l.won[0][i], l.won[1][i]] : [l.won[0][row + 1], l.won[1][row + 1]];
      expect(width / 2 - middle(a)).toBeCloseTo(middle(b) - width / 2, 5);
    });
  });

  it('is the same height whoever is on it', () => {
    expect(new Set(all.map((l) => l.height)).size).toBe(1);
  });

  it('keeps them big enough to be the point', () => {
    for (const l of all) for (const s of l.shots) expect(s.h).toBeGreaterThan(120);
  });
});
