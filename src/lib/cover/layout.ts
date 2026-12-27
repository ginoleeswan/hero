// Where everything on the cover goes, worked out before any of it is drawn. The number is read
// first, so nobody stands in front of more of it than their hair covers, and their face is
// always clear of the words.
import { nameLines, type NameLines } from '../profile/stage';

/** Wide enough for them to stand next to the words. */
export const BESIDE = 700;
/** The widest the words go, which is the same as everything under them. */
const MOST = 1184;

/** Each number in Flame, in thousandths of its size: how wide, and the ink at either side. */
const WIDE = [658, 295, 531, 560, 616, 572, 540, 538, 562, 540];
const TALL = 0.714;
/** From the top of the line it is on to the top of the ink, when the line is as tall as it is. */
const DROP = 0.186;
const TIGHT = -0.03;

/** How much of the number their hair can go over. */
const OVER = 0.36;
/** From the eyes to under the chin, in heads. */
const CHIN = 0.92;

/** Lower than this there is no room for all of it, and the page is scrolled instead. */
const LEAST = { phone: 540, wide: 616 };
/** How wide a letter of the line is on average, for how big it is, and how far apart they are. */
const LETTER = 0.47;
export const LEADING = 1.36;
/** The line is this wide at the most. */
export const MEASURE = 500;

export const STRIP = 72;
export const BUTTON = { phone: 46, wide: 52 };

export interface CoverLayout {
  beside: boolean;
  height: number;
  edge: number;
  number: { x: number; y: number; size: number; w: number; tall: number; tight: number };
  /** How big their head is, and where the middle of their eyes and the end of their nose are. */
  head: number;
  eyes: number;
  /** From the side they are looking away from, on a phone. */
  nose: number;
  name: NameLines;
  /** The tops of each of the words, and how wide they can be. */
  at: { long: number | null; name: number; line: number; button: number; strip: number };
  room: number;
  lineSize: number;
}

const between = (v: number, least: number, most: number) => Math.min(most, Math.max(least, v));

export const numberWidth = (n: string): number =>
  [...n].reduce((sum, d) => sum + WIDE[Number(d)], 0) / 1000 + (n.length - 1) * TIGHT;

/** How tall the line comes out. The shortest of them has the room of two, so nothing jumps. */
export function lineHigh(letters: number, size: number, room: number): number {
  const rows = Math.ceil((letters * LETTER * size) / (room * 0.95));
  return Math.max(2, rows) * Math.round(size * LEADING);
}

export function coverLayout(
  {
    number,
    name,
    crown,
    line: said,
    why = null,
  }: { number: string; name: string; crown: number; line: string; why?: string | null },
  { width, height: given, top }: { width: number; height: number; top: number },
): CoverLayout {
  const height = Math.max(given, width < BESIDE ? LEAST.phone : LEAST.wide);
  const across = numberWidth(number);
  if (width < BESIDE) {
    const room = width - 40;
    const names = nameLines(name, room, Math.min(46, width * 0.115));
    const tallName = names.lineHeight + (names.lines.length - 1) * names.step;
    const roomy = height >= 700;
    const strip = height - STRIP - 6;
    const button = strip - BUTTON.phone - (roomy ? 22 : 12);
    const line = button - lineHigh(said.length, 16.5, room) - (roomy ? 16 : 11);
    const nameTop = line - tallName - 1;
    // The number is the date already, so there is only a line about the day when it is a day
    // for something. It was across their mouth.
    const long = why ? nameTop - 24 : null;
    const numberTop = top + (roomy ? 14 : 0);
    // What is left is theirs and the number's.
    const left = (long ?? nameTop) - numberTop;
    const size = Math.min((left * 0.45) / TALL, (width - 44) / across);
    const tall = size * TALL;
    const up = Math.min(crown, 1.5);
    const head = Math.min(width * 0.44, (left - tall * (1 - OVER)) / (up + CHIN));
    // A small head on a tall phone has room over it, which goes above and below alike.
    const spare = Math.max(0, left - tall * (1 - OVER) - head * (up + CHIN));
    return {
      beside: false,
      height,
      edge: 20,
      number: {
        x: (width - across * size) / 2,
        y: numberTop + spare * 0.3 - size * DROP,
        size,
        w: across * size,
        tall,
        tight: size * TIGHT,
      },
      head,
      eyes: numberTop + spare * 0.6 + tall * (1 - OVER) + head * up,
      nose: width / 2 + head * 0.54,
      name: names,
      at: { long, name: nameTop, line, button, strip },
      room,
      lineSize: 16.5,
    };
  }
  const edge = Math.max(width >= 1200 ? 48 : 40, (width - MOST) / 2);
  const head = Math.round(between((height - top) * 0.34, 132, Math.min(270, width * 0.175)));
  const nose = width - head * 1.95;
  const room = Math.round(Math.min(640, nose - edge - 28));
  const names = nameLines(name, room, width >= 1100 ? 88 : 60);
  const tallName = names.lineHeight + (names.lines.length - 1) * names.step;
  const roomy = height - top > 620;
  const strip = height - STRIP - (roomy ? 34 : 18);
  const tallLine = lineHigh(said.length, 22, Math.min(room, MEASURE));
  const words = 24 + tallName + 8 + tallLine + (roomy ? 24 : 16) + BUTTON.wide;
  const first = top + (roomy ? 20 : 6);
  const gap = roomy ? 30 : 18;
  const left = strip - (roomy ? 34 : 18) - first - words - gap;
  // As far as their nose and a little behind it: enough to be standing in front of it.
  const size = Math.min(Math.max(150, left) / TALL, (nose + head * 0.42 - edge) / across);
  const tall = size * TALL;
  const start = first + Math.max(0, left - tall) / 2;
  const long = start + tall + gap;
  return {
    beside: true,
    height,
    edge,
    // The ink of it is on the same line as the words under it.
    number: {
      x: edge - size * 0.022,
      y: start - size * DROP,
      size,
      w: across * size,
      tall,
      tight: size * TIGHT,
    },
    head,
    eyes: Math.round(top + (height - top) * 0.44),
    nose,
    name: names,
    at: {
      long,
      name: long + 24,
      line: long + 24 + tallName + 8,
      button: long + 24 + tallName + 8 + tallLine + (roomy ? 24 : 16),
      strip,
    },
    room,
    lineSize: 22,
  };
}
