import { debateLayout, type DebateLayout } from '../../../src/lib/debate/debateLayout';
import { flameWidth } from '../../../src/lib/game/fit';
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

const NAMES: [string, string][] = [
  ['Aquaman', 'Colossus'],
  ['Bane', 'Martian Manhunter'],
  ['Contessa Erica Alexandra Del Portenza', 'Q'],
];

const apart = (a: Box, b: Box) =>
  a.x + a.w <= b.x + 0.5 ||
  b.x + b.w <= a.x + 0.5 ||
  a.y + a.h <= b.y + 0.5 ||
  b.y + b.h <= a.y + 0.5;
const within = (inner: Box, outer: Box) =>
  inner.x >= outer.x - 0.5 &&
  inner.x + inner.w <= outer.x + outer.w + 0.5 &&
  inner.y >= outer.y - 0.5 &&
  inner.y + inner.h <= outer.y + outer.h + 0.5;
const middle = (b: Box) => b.x + b.w / 2;

describe.each(SCREENS)('the debate on a %s', (_name, width, height, top) => {
  const all: DebateLayout[] = NAMES.flatMap((names) =>
    SPLITS.map((wins) => debateLayout({ names, width, height, top, tests: 6, wins })),
  );

  it('keeps everything on the stage', () => {
    for (const l of all) {
      const stage = { x: 0, y: top, w: width, h: l.height - top };
      const boxes = [l.title, l.line, l.panel, ...l.names, ...l.row, ...l.won.flat(), l.foot];
      expect(boxes.filter((b) => !within(b, stage))).toEqual([]);
    }
  });

  it('keeps the names and what has been won on the paintings', () => {
    for (const l of all) {
      expect([...l.names, ...l.won.flat()].filter((b) => !within(b, l.panel))).toEqual([]);
    }
  });

  it('centres the paintings, the row of tests and the button', () => {
    for (const { panel, row, foot } of all) {
      expect(middle(panel)).toBeCloseTo(width / 2, 5);
      expect((row[0].x + row[5].x + row[5].w) / 2).toBeCloseTo(width / 2, 5);
      expect(middle(foot)).toBeCloseTo(width / 2, 5);
    }
  });

  it('never puts one thing on top of another', () => {
    for (const l of all) {
      const before = [l.title, l.line, l.panel, ...l.row];
      const after = [l.title, l.line, l.panel, l.foot];
      const onPaintings = [...l.names, ...l.won.flat()];
      for (const set of [before, after, onPaintings]) {
        set.forEach((a, i) => set.slice(i + 1).forEach((b) => expect(apart(a, b)).toBe(true)));
      }
    }
  });

  it('keeps the VS clear of both names and of the row under it', () => {
    for (const l of all) {
      expect(middle(l.vs)).toBeCloseTo(width / 2, 5);
      for (const b of [...l.names, ...l.row]) expect(apart(l.vs, b)).toBe(true);
    }
  });

  it('gives a name enough room for its size', () => {
    all.forEach((l, i) => {
      const names = NAMES[Math.floor(i / SPLITS.length)];
      names.forEach((name, side) => {
        const lines = l.nameLines[side];
        expect(flameWidth(name) * l.nameSize).toBeLessThanOrEqual(l.names[side].w * lines);
        expect(l.names[side].h / lines).toBeGreaterThanOrEqual(l.nameSize * 1.22);
      });
    });
  });

  it('mirrors what each side wins', () => {
    const l = debateLayout({ names: NAMES[0], width, height, top, tests: 6, wins: [3, 3] });
    l.won[0].forEach((a, i) => {
      const b = l.won[1][i];
      expect(width / 2 - middle(a)).toBeCloseTo(middle(b) - width / 2, 5);
      expect(a.y).toBeCloseTo(b.y, 5);
    });
  });

  // Whoever is standing there is more use than what they have won.
  it('leaves the middle of each painting clear', () => {
    for (const { panel, won } of all) {
      for (const b of won[0]) expect(b.x + b.w).toBeLessThan(panel.x + panel.w * 0.36);
      for (const b of won[1]) expect(b.x).toBeGreaterThan(panel.x + panel.w * 0.64);
    }
  });

  it('is the same height however it goes', () => {
    expect(new Set(all.map((l) => l.height)).size).toBe(1);
  });

  it('keeps the paintings big enough to be the point', () => {
    for (const { panel } of all) expect(panel.h).toBeGreaterThan(225);
  });
});
