import { buildLayout, stand, type BuildLayoutInput } from '../../../src/lib/matchmaker/layout';
import type { Size } from '../../../src/lib/matchmaker/types';
import type { Box } from '../../../src/lib/game/packetLayout';

const SCREENS: [name: string, width: number, height: number][] = [
  ['small phone', 360, 560],
  ['phone in Safari', 390, 700],
  ['big phone', 430, 860],
  ['tablet', 820, 1100],
  ['laptop', 1280, 700],
  ['desktop', 1440, 860],
  ['large', 1920, 1080],
];
const SIZES: Size[] = [1, 2, 3, 4, 5];
const at = (width: number, height: number, more: Partial<BuildLayoutInput> = {}) =>
  buildLayout({
    width,
    height,
    top: 64,
    bottom: 0,
    size: 1,
    turn: 'a',
    full: false,
    keyboard: false,
    ...more,
  });
const inside = (b: Box, width: number, height: number) =>
  b.x >= -width * 0.05 && b.x + b.w <= width * 1.05 && b.y >= 0 && b.y + b.h <= height + 0.5;
const overlap = (a: Box, b: Box) =>
  a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;

describe.each(SCREENS)('the fight builder on a %s', (_, width, height) => {
  it.each(SIZES)('keeps everything on the page, %i a side', (size) => {
    for (const full of [false, true]) {
      const l = at(width, height, { size, full });
      for (const b of [l.sizes, l.shots.a, l.shots.b, l.bar, l.names.a, l.names.b]) {
        expect(inside(b, width, height)).toBe(true);
      }
      if (l.title) expect(overlap(l.title, l.sizes)).toBe(false);
    }
  });

  it('shows at least two rows of faces above the buttons', () => {
    const l = at(width, height);
    const head = 52;
    expect(l.bar.y - l.deck.y - head).toBeGreaterThan(l.tile.h * 1.4);
    expect(l.columns).toBeGreaterThanOrEqual(4);
  });

  it('mirrors the poster about the middle', () => {
    const l = at(width, height, { full: true });
    expect(l.shots.a.x + (l.shots.b.x + l.shots.b.w)).toBeCloseTo(width, 0);
    expect(l.shots.a.w).toBeCloseTo(l.shots.b.w);
    expect(l.vs.x + l.vs.w / 2).toBeCloseTo(width / 2);
    expect(l.bar.x + l.bar.w / 2).toBeCloseTo(width / 2);
  });

  it('gives the side whose turn it is more room', () => {
    const l = at(width, height, { turn: 'b' });
    expect(l.shots.b.w).toBeGreaterThan(l.shots.a.w);
  });

  it.each(SIZES)('leaves the switch clear of everybody, %i a side', (size) => {
    for (const full of [false, true]) {
      const l = at(width, height, { size, full });
      for (const side of ['a', 'b'] as const) {
        for (const p of stand(l.shots[side], Array(size).fill(0.72), side === 'b')) {
          expect(overlap(p, l.sizes)).toBe(false);
        }
      }
    }
  });

  it.each(SIZES)('keeps the VS off the faces nearest it, %i a side', (size) => {
    const l = at(width, height, { size, full: true });
    if (!l.wide || size === 1) return;
    expect(l.vs.x - (l.shots.a.x + l.shots.a.w)).toBeGreaterThan(-l.vs.w * 0.08);
    expect(l.shots.b.x - (l.vs.x + l.vs.w)).toBeGreaterThan(-l.vs.w * 0.08);
  });

  it.each(SIZES)('never puts the VS over a name, %i a side', (size) => {
    const l = at(width, height, { size, full: true });
    for (const side of ['a', 'b'] as const) expect(overlap(l.vs, l.names[side])).toBe(false);
  });

  it.each(SIZES)('never puts the VS over the button, %i a side', (size) => {
    const l = at(width, height, { size, full: true });
    expect(overlap(l.vs, l.bar)).toBe(false);
  });
});

describe('standing together', () => {
  const shot = { x: 10, y: 20, w: 300, h: 420 };
  it.each(SIZES)('keeps %i of them in their box, feet on the floor', (n) => {
    const placed = stand(shot, Array(n).fill(0.68), false);
    expect(placed).toHaveLength(n);
    for (const p of placed) {
      expect(p.x).toBeGreaterThanOrEqual(shot.x - 1);
      expect(p.x + p.w).toBeLessThanOrEqual(shot.x + shot.w + 1);
      expect(p.y).toBeGreaterThanOrEqual(shot.y - 1);
      expect(p.y + p.h).toBeLessThanOrEqual(shot.y + shot.h + 1);
    }
    expect(Math.max(...placed.map((p) => p.y + p.h))).toBeCloseTo(shot.y + shot.h);
  });

  it.each(SIZES)('keeps %i narrow ones under the title too', (n) => {
    for (const p of stand(shot, Array(n).fill(0.52), false)) {
      expect(p.y).toBeGreaterThanOrEqual(shot.y - 1);
    }
  });

  it('is the same picture turned round for the other side', () => {
    const a = stand(shot, [0.7, 0.6, 0.66, 0.7, 0.62], false);
    const b = stand(shot, [0.7, 0.6, 0.66, 0.7, 0.62], true);
    a.forEach((p, i) => {
      expect(b[i].x).toBeCloseTo(2 * shot.x + shot.w - p.x - p.w);
      expect(b[i].y).toBeCloseTo(p.y);
    });
  });

  it('lifts the back row clear of the front one', () => {
    const placed = stand(shot, Array(5).fill(0.68), false);
    const front = placed.filter((p) => p.z > 5);
    const back = placed.filter((p) => p.z <= 5);
    expect(front).toHaveLength(2);
    expect(back).toHaveLength(3);
    expect(Math.min(...front.map((p) => p.y))).toBeGreaterThan(
      Math.min(...back.map((p) => p.y)) + shot.h * 0.12,
    );
  });
});
