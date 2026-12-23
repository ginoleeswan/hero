import { PAPER_SHEET_RADIUS } from '../../../src/components/ui/PaperSheet';
import { frontOf } from '../../../src/lib/debate/stand';
import { openingLayout, MOST_A_SIDE } from '../../../src/lib/film/opening';
import type { Face, Sides } from '../../../src/lib/film/people';
import type { Box } from '../../../src/lib/game/packetLayout';

const SCREENS = [
  { width: 320, height: 568 },
  { width: 375, height: 667 },
  { width: 402, height: 760 },
  { width: 430, height: 850 },
  { width: 768, height: 1000 },
  { width: 1024, height: 700 },
  { width: 1280, height: 720 },
  { width: 1440, height: 860 },
  { width: 1920, height: 1000 },
  { width: 2560, height: 1300 },
];
const who = (...ids: string[]): Face[] => ids.map((id) => ({ id, name: id }));
// Gandalf's hat, Black Manta's visor and Electro's points are as awkward as they come.
const [GANDALF, MANTA, ELECTRO] = ['h_f19af6c1-a1e7-49e3-a725-5dc0a5e2fd7c', '105', 'cv-3228'];
const CASES: Record<string, Sides> = {
  nobody: [[], []],
  one: [[], who('655')],
  two: [who(GANDALF), who(MANTA)],
  four: [who('69', '165'), who(ELECTRO, '370')],
  eight: [who(GANDALF, '165', '69', '620'), who(MANTA, ELECTRO, '208', '655')],
};
const TITLES = ['Frozen', 'DC Showcase - Constantine: The House of Mystery'];

const over = (a: Box, b: Box) =>
  Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 &&
  Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;

const every: [string, Parameters<typeof openingLayout>[0]][] = SCREENS.flatMap((screen) =>
  Object.entries(CASES).flatMap(([people, sides]) =>
    TITLES.flatMap((title) =>
      [true, false].map((poster): [string, Parameters<typeof openingLayout>[0]] => [
        `${screen.width}x${screen.height}, ${people}, ${title.slice(0, 6)}${poster ? '' : ', no poster'}`,
        { ...screen, top: 64, title, line: 'The legend ends.', facts: true, poster, sides },
      ]),
    ),
  ),
);

describe('openingLayout', () => {
  it.each(every)('nothing is on top of anything else: %s', (_, screen) => {
    const l = openingLayout(screen);
    const words = [l.title, l.line, l.facts, l.buttons];
    words.forEach((a, i) => words.slice(i + 1).forEach((b) => expect(over(a, b)).toBe(false)));
    if (l.poster) {
      words.forEach((w) => expect(over(l.poster!, w)).toBe(false));
      expect(l.poster.x).toBeGreaterThanOrEqual(8);
      expect(l.poster.x + l.poster.w).toBeLessThanOrEqual(screen.width - 8);
      expect(l.poster.h).toBeGreaterThan(130);
    }
    // The beige comes up over the end of it, and that is not to touch the buttons.
    expect(l.buttons.y + l.buttons.h).toBeLessThanOrEqual(l.height - PAPER_SHEET_RADIUS - 16);
  });

  it.each(every)('every face can be seen: %s', (_, screen) => {
    const l = openingLayout(screen);
    const [good, bad] = screen.sides;
    if (good.length + bad.length > 0) expect(l.faces.length).toBeGreaterThan(0);
    for (const f of l.faces) {
      const nose = f.side === 'left' ? f.touch.x + f.touch.w : f.touch.x;
      if (l.poster && l.wide) {
        // Nobody's nose, or what sticks out in front of it, is behind the poster.
        const head = f.touch.h / 1.75;
        const front = f.place === 0 ? frontOf(f.id) * head : 0;
        const edge = f.side === 'left' ? l.poster.x - nose : nose - (l.poster.x + l.poster.w);
        expect(edge - front).toBeGreaterThan(0);
      }
      if (f.place === 0) {
        expect(nose).toBeGreaterThan(0);
        expect(nose).toBeLessThan(screen.width);
        // Their eyes are under the words, and their mouths are over the buttons.
        expect(f.touch.y).toBeGreaterThanOrEqual(l.facts.y);
        expect(f.touch.y + f.touch.h).toBeLessThanOrEqual(l.height);
        // Their name is never on their face.
        expect(f.tag.y).toBeGreaterThan(f.touch.y + f.touch.h);
      }
    }
  });

  it.each(every)('there are as many on one side as on the other: %s', (_, screen) => {
    const { faces } = openingLayout(screen);
    const [left, right] = ['left', 'right'].map((s) => faces.filter((f) => f.side === s));
    if (faces.length > 1) expect(left).toHaveLength(right.length);
    expect(left.length).toBeLessThanOrEqual(MOST_A_SIDE);
  });

  it('leaves no empty dark between the poster and the buttons on a tablet', () => {
    for (const [width, height] of [
      [744, 1080],
      [768, 1000],
      [820, 1180],
      [1024, 1300],
    ]) {
      for (const sides of [CASES.two, CASES.four, CASES.eight]) {
        const l = openingLayout({
          ...{ width, height, top: 64, title: 'Frozen', line: 'The legend ends.' },
          ...{ facts: true, poster: true, sides },
        });
        expect(l.buttons.y - (l.poster!.y + l.poster!.h)).toBeLessThan(64);
      }
    }
  });

  it('lets the story show on the first screen, on anything but the smallest', () => {
    for (const screen of SCREENS.filter((s) => s.height >= 760 || s.width >= 1280)) {
      for (const sides of Object.values(CASES)) {
        const l = openingLayout({
          ...screen,
          top: 64,
          title: 'Frozen',
          line: 'The legend ends.',
          facts: true,
          poster: true,
          sides,
        });
        // What it is called, on the beige that has come up over the end of this.
        expect(l.height - PAPER_SHEET_RADIUS).toBeLessThanOrEqual(screen.height - 62);
      }
    }
  });
});
