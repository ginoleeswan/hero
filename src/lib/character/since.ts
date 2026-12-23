// From the first comic somebody was in to the ones that are out this week. The year is behind
// all of it: the first comic is in front of the year it came out, the years go by, and it goes
// over to be the first in a row of the others. By how far somebody has scrolled, from 0 to 1.
import type { Key } from '../landing/scroll';

export interface Since {
  /** How many points of scrolling it is. */
  far: number;
  height: number;
  /** How far down the light goes, which is all of the screen, whatever there is on it. */
  lit: number;
  heading: number;
  year: { y: number; size: number };
  /** The first one, on its own. */
  first: { x: number; y: number; w: number; h: number };
  /** Under it, or on either side of it where there is room. */
  said: number;
  /** The row it goes to. */
  row: { y: number; w: number; h: number; gap: number };
}

/** A cover is this much wider than it is high. */
const SHAPE = 0.658;
/** How wide each number is, for how big it is. They are nothing like the same. */
const WIDE = [0.658, 0.295, 0.531, 0.56, 0.616, 0.572, 0.54, 0.538, 0.562, 0.54];
const across = (year: number) =>
  [...String(year)].reduce((sum, digit) => sum + WIDE[Number(digit)], 0);
/** From the bottom of the row to how many of them there are. */
export const OUT = 74;
/** How far one goes to be clear of the next. */
const CLEAR = 0.86;
const SOFT = 'cubic-bezier(0.45, 0, 0.2, 1)';
const LANDS = 'cubic-bezier(0.2, 0.8, 0.3, 1)';

export function sinceOf({
  years,
  width,
  column,
  screen,
  wide,
}: {
  /** The first and the last, which are the two that stop. */
  years: [number, number];
  width: number;
  column: number;
  screen: number;
  wide: boolean;
}): Since {
  const height = Math.max(wide ? 620 : 520, Math.min(screen, wide ? 1000 : 1100));
  const heading = wide ? 96 : Math.max(28, height * 0.075);
  const most = column / Math.max(...years.map(across));
  const size = Math.floor(Math.min(most, height * (wide ? 0.3 : 0.23)));
  const y = heading + (wide ? 52 : 34);
  const h = Math.round(height * (wide ? 0.46 : 0.49));
  const top = y + size * 0.84;
  const first = { x: width / 2, y: top, w: Math.round(h * SHAPE), h };
  const rowH = Math.round(Math.min(wide ? 330 : height * 0.3625, h * 0.78));
  const row = { y: Math.round(top + (h - rowH) * 0.42), w: Math.round(rowH * SHAPE), h: rowH, gap: wide ? 20 : 14 }; // prettier-ignore
  return {
    far: Math.round(screen * 1.1),
    // Only as much as there is of it, so that what comes next is not a long way down.
    height: Math.max(top + h + 100, row.y + row.h + OUT + 60),
    lit: height,
    heading,
    year: { y, size },
    first,
    said: top + h + 26,
    row,
  };
}

/** The year it was, the start of every ten years since, and the year it is. */
export function yearsBetween(from: number, to: number): number[] {
  const tens: number[] = [];
  for (let y = (Math.floor(from / 10) + 1) * 10; y < to; y += 10) tens.push(y);
  return [from, ...tens, to];
}

const ROLLS: [number, number] = [0.1, 0.72];

/** One of them going by, from under to over, with the first and the last staying where they are. */
export function rolls(i: number, of: number, size: number): Key[] {
  const [from, to] = ROLLS;
  const each = (to - from) / (of - 1);
  const at = from + each * i;
  const [under, over] = [
    { y: size * CLEAR, o: 0 },
    { y: -size * CLEAR, o: 0 },
  ];
  return [
    ...(i === 0 ? [] : [[at - each, under, 'linear'] as Key]),
    [at, { y: 0, o: 1 }, i === of - 1 ? SOFT : 'linear'],
    ...(i === of - 1 ? [] : [[at + each, over] as Key]),
  ];
}

/** From out in front on its own to the first of the row. */
export const goesOver = ({ first, row }: Since, edge: number): Key[] => {
  const slot = { x: edge + row.w / 2, y: row.y + row.h / 2 };
  return [
    [0, { x: 0, y: 8, r: -1.5 }],
    [0.12, { x: 0, y: 0, r: -1.5 }, SOFT],
    [0.66, { x: slot.x - first.x, y: slot.y - first.y - first.h / 2, s: row.h / first.h, r: 0 }],
  ];
};

/** And the others, one after another, from the side that they are out on. */
export const comesIn = (i: number, width: number): Key[] => [
  [0.34 + i * 0.05, { x: width * 0.55, y: 46, r: 9, o: 0 }, LANDS],
  [0.64 + i * 0.05, { x: 0, y: 0, r: 0, o: 1 }],
];

/** What is said about the first, and then what is said about the rest. */
export const SAID: { then: Key[]; now: Key[] } = {
  then: [
    [0.14, { y: 0, o: 1 }],
    [0.3, { y: -18, o: 0 }],
  ],
  now: [
    [0.46, { y: 18, o: 0 }],
    [0.64, { y: 0, o: 1 }],
  ],
};
