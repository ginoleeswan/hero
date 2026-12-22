import { clashLayout, groupShot, handSlots } from '../../../src/lib/clash/clashLayout';
import type { Box } from '../../../src/lib/game/packetLayout';

const SIZES: [string, number, number, number, number][] = [
  ['small phone', 360, 560, 64, 0],
  ['phone in a browser', 390, 664, 64, 0],
  ['phone', 390, 844, 64, 34],
  ['native phone', 402, 874, 66, 34],
  ['big phone', 430, 932, 64, 34],
  ['tablet', 768, 1024, 64, 0],
  ['tablet on its side', 1024, 768, 64, 0],
  ['short laptop', 1280, 640, 64, 0],
  ['laptop', 1440, 900, 64, 0],
  ['desktop', 1920, 1080, 64, 0],
];
const right = (b: Box) => b.x + b.w;
const under = (b: Box) => b.y + b.h;
const overlap = (a: Box, b: Box) =>
  Math.min(right(a), right(b)) - Math.max(a.x, b.x) > 0.5 &&
  Math.min(under(a), under(b)) - Math.max(a.y, b.y) > 0.5;

describe.each(SIZES)('%s', (_, width, height, top, bottom) => {
  const l = clashLayout({ width, height, top, bottom, rounds: 5 });
  const inside = (b: Box) =>
    b.x >= -0.5 && right(b) <= width + 0.5 && b.y >= top - 0.5 && under(b) <= height + 0.5;

  it('keeps everything on the screen and clear of the header', () => {
    const boxes = [
      l.tool,
      ...l.tests,
      l.word,
      l.mine,
      l.theirs,
      l.mineLabel,
      l.theirsLabel,
      l.hand,
      l.pick.title,
      ...l.pick.shots,
      ...l.pick.names,
      l.end.shot,
      l.end.title,
      l.end.card,
    ];
    expect(boxes.filter((b) => !inside(b) || b.w < 36 || b.h < 24)).toEqual([]);
  });

  it('balances the two fighters about the middle', () => {
    expect((l.mine.x + right(l.theirs)) / 2).toBeCloseTo(width / 2, 0);
    expect((l.mineLabel.x + right(l.theirsLabel)) / 2).toBeCloseTo(width / 2, 0);
    if (!l.wide) {
      // Half a turn of the stage lands each fighter on the other.
      const cy = (l.theirs.y + under(l.mine)) / 2;
      expect(l.mine.y + under(l.theirs)).toBeCloseTo(cy * 2, 0);
    }
  });

  it('puts nothing on top of anything it should not', () => {
    expect(overlap(l.word, l.theirs)).toBe(false);
    expect(overlap(l.mine, l.hand)).toBe(false);
    expect(overlap(l.theirsLabel, l.theirs)).toBe(false);
    expect(overlap(l.mineLabel, l.mine)).toBe(false);
    expect(overlap(l.tool, l.tests[0])).toBe(false);
    expect(overlap(l.pick.shots[0], l.pick.title)).toBe(false);
    expect(overlap(l.pick.shots[1], l.pick.title)).toBe(false);
    expect(overlap(l.pick.shots[0], l.pick.shots[1])).toBe(false);
    expect(overlap(l.end.title, l.end.card)).toBe(false);
    expect(overlap(l.end.shot, l.end.card)).toBe(false);
  });

  it('closes the hand up around the middle as it empties', () => {
    for (const n of [5, 4, 3, 2, 1]) {
      const cards = handSlots(l.hand, n);
      expect((cards[0].x + right(cards[n - 1])) / 2).toBeCloseTo(width / 2, 0);
      expect(cards[0].x).toBeGreaterThanOrEqual(l.hand.x - 0.5);
    }
  });

  it('keeps a group inside its box whichever way it faces', () => {
    for (const mirror of [false, true]) {
      const [shot] = l.pick.shots;
      for (const p of groupShot(shot, [0.72, 0.9, 1.05, 0.6, 0.8], mirror)) {
        expect(p.x).toBeGreaterThanOrEqual(shot.x - 0.5);
        expect(right(p)).toBeLessThanOrEqual(right(shot) + 0.5);
        expect(under(p)).toBeCloseTo(under(shot), 0);
      }
    }
  });

  // They all face the same way, so whoever is in front may only cover the back
  // of the next head. Faces are in the leading half.
  it('shows every face, and the captain biggest and in the middle', () => {
    const shapes = [
      [0.72, 0.9, 1.05, 0.6, 0.8],
      [1.1, 0.5, 0.5, 0.95, 1.05],
      [0.7, 0.7, 0.7],
      [0.62, 1.1, 0.8, 0.7],
    ];
    const [shot] = l.pick.shots;
    for (const ratios of shapes) {
      for (const mirror of [false, true]) {
        const group = groupShot(shot, ratios, mirror);
        group.forEach((p) => {
          const over = group.filter((q) => q.z > p.z);
          const lead = mirror
            ? Math.min(...over.map((q) => q.x), right(p)) - p.x
            : right(p) - Math.max(...over.map(right), p.x);
          expect(lead / p.w).toBeGreaterThanOrEqual(0.55);
        });
        expect(Math.max(...group.map((p) => p.h))).toBeCloseTo(group[0].h, 5);
        const front = (p: Box) => (mirror ? p.x : right(p));
        const across = [...group].sort((a, b) => front(a) - front(b)).indexOf(group[0]);
        expect(Math.abs(across - (group.length - 1) / 2)).toBeLessThanOrEqual(0.5);
      }
    }
  });
});
