import { debateLayout, type DebateLayout } from '../../../src/lib/debate/debateLayout';
import { flameWidth } from '../../../src/lib/game/fit';
import crowns from '../../../src/lib/debate/crowns.json';
import { boltOf } from '../../../src/lib/debate/painting';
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
  const all: DebateLayout[] = NAMES.map((names) =>
    debateLayout({ names, width, height, top, tests: 6 }),
  );

  it('keeps everything on the stage', () => {
    for (const l of all) {
      const stage = { x: 0, y: top, w: width, h: l.height - top };
      const boxes = [l.title, l.line, ...l.names, l.vs, l.duel, ...l.scores, ...l.dots, l.foot];
      expect(boxes.filter((b) => !within(b, stage))).toEqual([]);
    }
  });

  it('has both of them as far from the middle as each other, with the VS in it', () => {
    for (const { noses, names, vs, duel, dots, foot, light } of all) {
      expect(width / 2 - noses[0]).toBeCloseTo(noses[1] - width / 2, 5);
      expect(width / 2 - middle(names[0])).toBeCloseTo(middle(names[1]) - width / 2, 5);
      for (const b of [vs, duel, foot]) expect(middle(b)).toBeCloseTo(width / 2, 5);
      expect((dots[0].x + dots[5].x + dots[5].w) / 2).toBeCloseTo(width / 2, 5);
      expect(light.x).toBeCloseTo(width / 2, 5);
      expect(dots.filter((d) => !within(d, foot))).toEqual([]);
    }
  });

  // It is behind both of them, so it can be bigger than the space there is, but only by as
  // much as can go behind a nose and a brow and still be read.
  it('puts the VS at the height of their eyes, behind the two of them', () => {
    for (const { vs, eyes, head, noses } of all) {
      expect(Math.abs(vs.y + vs.h / 2 - eyes)).toBeLessThan(head * 0.1);
      expect(middle(vs)).toBeCloseTo((noses[0] + noses[1]) / 2, 5);
      expect(vs.w).toBeGreaterThan(noses[1] - noses[0]);
      expect(vs.w).toBeLessThan((noses[1] - noses[0]) * 1.36);
    }
  });

  it('never puts one thing on top of another', () => {
    for (const l of all) {
      for (const set of [
        [l.title, l.line, l.vs, l.foot],
        [l.duel, ...l.scores],
        l.dots,
        [...l.names, l.foot],
      ]) {
        set.forEach((a, i) => set.slice(i + 1).forEach((b) => expect(apart(a, b)).toBe(true)));
      }
      for (const score of l.scores) expect(score.y + score.h).toBeLessThan(l.names[0].y + 1);
    }
  });

  it('keeps a score on its own side of the line, which leans', () => {
    for (const { vs, scores } of all) {
      const { top: from, bottom: to } = boltOf(vs);
      const line = (y: number) => from.x + ((y - from.y) * (to.x - from.x)) / (to.y - from.y);
      const [left, right] = scores;
      expect(left.x + left.w).toBeLessThan(line(left.y + left.h));
      expect(right.x).toBeGreaterThan(line(right.y));
    }
  });

  it('never brings the winner’s name into the other one’s', () => {
    all.forEach((l, i) => {
      const half = (side: 0 | 1) =>
        (l.nameLines[side] > 1 ? l.names[side].w : flameWidth(NAMES[i][side]) * l.nameSize) / 2;
      const gap = middle(l.names[1]) - middle(l.names[0]) - half(0) - half(1);
      expect(l.win.names[0]).toBeGreaterThanOrEqual(0);
      expect(l.win.names[0]).toBeLessThanOrEqual(Math.max(0, gap));
    });
  });

  it('gives a name enough room for its size', () => {
    all.forEach((l, i) => {
      NAMES[i].forEach((name, side) => {
        const lines = l.nameLines[side];
        expect(flameWidth(name) * l.nameSize).toBeLessThanOrEqual(l.names[side].w * lines);
        expect((l.names[side].h - l.labelH) / lines).toBeGreaterThanOrEqual(l.nameSize * 1.22);
      });
    });
  });

  it('has the names and buttons in the same place whoever is on it', () => {
    const tall = debateLayout({ names: NAMES[0], crown: 2.4, width, height, top, tests: 6 });
    for (const l of [...all, tall]) {
      expect(l.height).toBe(all[0].height);
      expect(l.names[0].y).toBe(all[0].names[0].y);
      expect(l.foot).toEqual(all[0].foot);
    }
  });

  it('keeps the faces big enough to be the point', () => {
    for (const { head } of all) expect(head).toBeGreaterThan(80);
  });

  it('stands them far enough down for the tallest hair to be clear of the words', () => {
    for (const crown of new Set(Object.values(crowns))) {
      const l = debateLayout({ names: NAMES[0], crown, width, height, top, tests: 6 });
      expect(l.eyes - l.head * crown).toBeGreaterThanOrEqual(l.line.y + l.line.h);
    }
  });

  it('shows it all without scrolling, unless it is a very short window', () => {
    if (height < 600) return;
    for (const l of all) expect(l.height).toBeLessThanOrEqual(height);
  });
});
