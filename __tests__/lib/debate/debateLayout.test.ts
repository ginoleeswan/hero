import { PUSH, debateLayout, type DebateLayout } from '../../../src/lib/debate/debateLayout';
import { flameWidth } from '../../../src/lib/game/fit';
import faces from '../../../src/lib/debate/faces.json';
import { cutShowing } from '../../../src/lib/debate/painting';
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
      const boxes = [l.title, l.line, l.panel, l.bar, l.vs, l.duel, ...l.dots, l.foot];
      expect(boxes.filter((b) => !within(b, stage))).toEqual([]);
    }
  });

  it('carries the picture straight on into the bar, with the names and scores in it', () => {
    for (const l of all) {
      expect(l.bar).toMatchObject({ x: l.panel.x, y: l.panel.y + l.panel.h, w: l.panel.w });
      expect([...l.names, ...l.scores].filter((b) => !within(b, l.bar))).toEqual([]);
    }
  });

  it('fights each round over the edge, below the eyes and clear of the names', () => {
    for (const { duel, panel, bar } of all) {
      expect(middle(duel)).toBeCloseTo(width / 2, 5);
      expect(duel.y).toBeGreaterThan(panel.y + panel.h * 0.6);
      expect(duel.y + duel.h).toBeLessThan(bar.y + bar.h * 0.2);
    }
  });

  it('keeps a score clear of both names, however far the edge is pushed', () => {
    for (const { names, scores, panel } of all) {
      const push = panel.w * PUSH;
      expect(scores[0].x - push).toBeGreaterThanOrEqual(names[0].x + names[0].w - 0.5);
      expect(scores[1].x + scores[1].w + push).toBeLessThanOrEqual(names[1].x + 0.5);
    }
  });

  it('centres the paintings, the dots and the button, with the buttons where the dots were', () => {
    for (const { panel, dots, foot } of all) {
      expect(middle(panel)).toBeCloseTo(width / 2, 5);
      expect((dots[0].x + dots[5].x + dots[5].w) / 2).toBeCloseTo(width / 2, 5);
      expect(dots.filter((d) => !within(d, foot))).toEqual([]);
      expect(middle(foot)).toBeCloseTo(width / 2, 5);
    }
  });

  it('never puts one thing on top of another', () => {
    for (const l of all) {
      const stage = [l.title, l.line, l.panel, l.bar, l.foot];
      for (const set of [stage, l.names, l.dots]) {
        set.forEach((a, i) => set.slice(i + 1).forEach((b) => expect(apart(a, b)).toBe(true)));
      }
    }
  });

  it('keeps the VS clear of both names and of what is under it', () => {
    for (const l of all) {
      expect(middle(l.vs)).toBeCloseTo(width / 2, 5);
      for (const b of [...l.names, l.foot]) expect(apart(l.vs, b)).toBe(true);
    }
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

  it('is the same height whoever is on it', () => {
    expect(new Set(all.map((l) => l.height)).size).toBe(1);
  });

  it('keeps the paintings big enough to be the point', () => {
    for (const { panel } of all) expect(panel.h).toBeGreaterThan(225);
  });
});

// Four in five were painted with the back of the head cut off, a straight line down
// through the hair. That has to be behind the frame, whoever they are up against.
it.each(SCREENS.filter(([, width]) => width >= 600))(
  'never shows where a head was cut off, on a %s',
  (_name, width, height, top) => {
    const ids = Object.keys(faces);
    const showing = ids.filter((id, i) => {
      const pair = [id, ids[(i * 7 + 3) % ids.length]] as [string, string];
      const { panel, vs, pop } = debateLayout({
        ids: pair,
        names: ['Bane', 'Storm'],
        width,
        height,
        top,
        tests: 6,
      });
      const seat = { ...vs, x: vs.x - panel.x, y: vs.y - panel.y };
      return cutShowing(pair, panel.w, panel.h, seat, pop) > 4;
    });
    expect(showing.length / ids.length).toBeLessThan(0.01);
  },
);
