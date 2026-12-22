// How big a name can be in the room there is, worked out rather than measured, so
// a layout can use it before anything has been drawn.

/** The tallest line Flame needs for its size without losing a descender. */
export const FLAME_LINE = 1.22;

/**
 * How wide each letter of Flame is, in hundredths of its size, from the space
 * onwards. Read out of assets/fonts/Flame-Regular.ttf.
 */
const WIDTHS = [
  18, 28, 42, 68, 50, 78, 69, 23, 32, 32, 43, 60, 28, 35, 28, 33, 66, 30, 53, 56, 62, 57, 54, 54,
  56, 54, 28, 28, 54, 60, 54, 50, 88, 71, 62, 62, 67, 58, 55, 69, 69, 29, 51, 67, 56, 85, 67, 74,
  57, 74, 64, 56, 65, 66, 72, 97, 69, 67, 56, 40, 33, 40, 54, 51, 25, 52, 57, 51, 57, 54, 38, 56,
  56, 24, 24, 55, 24, 80, 55, 56, 57, 57, 42, 46, 37, 56, 55, 82, 56, 54, 46, 42, 21, 42, 60,
];
/** Anything with an accent is about as wide as this. */
const OTHER = 62;

export const flameWidth = (words: string): number =>
  [...words].reduce((sum, c) => sum + (WIDTHS[c.charCodeAt(0) - 32] ?? OTHER), 0) / 100;

/** The largest size, up to `size`, at which Flame fits these words on one line. */
export const fitLine = (words: string, width: number, size: number): number =>
  // A shade under: browsers round each letter up.
  Math.min(size, (width / Math.max(0.5, flameWidth(words))) * 0.97);

/**
 * A name on a card in a grid. The narrowest card is a third of a phone, where the longest
 * word of some names is wider than the card and was cut in two: "Nightcrawle / r".
 */
export const cardNameSize = (name: string, width = 88, size = 15): number =>
  Math.max(11, Math.min(...name.split(/\s+/).map((word) => fitLine(word, width, size))));

/** The same on two lines, never breaking a word. */
export function fitTwoLines(words: string, width: number, size: number): number {
  const list = words.split(/\s+/);
  if (list.length < 2) return fitLine(words, width, size);
  // The best place to break it is wherever leaves the shorter long line.
  const longest = list.slice(1).map((_, i) => {
    const [top, bottom] = [list.slice(0, i + 1), list.slice(i + 1)].map((l) => l.join(' '));
    return flameWidth(top) > flameWidth(bottom) ? top : bottom;
  });
  return fitLine(
    longest.reduce((a, b) => (flameWidth(b) < flameWidth(a) ? b : a)),
    width,
    size,
  );
}

/**
 * One size for both names, on one line or two each, whichever is the bigger. A
 * name on two lines goes no larger than `stacked`, so it is not twice as tall.
 */
export function fitNames(
  names: readonly [string, string],
  width: number,
  size: number,
  stacked = size,
): { size: number; lines: [number, number] } {
  const both = Math.min(
    ...names.map((n) => Math.max(fitLine(n, width, size), fitTwoLines(n, width, stacked))),
  );
  return {
    size: both,
    lines: names.map((n) => (fitLine(n, width, size) >= both ? 1 : 2)) as [number, number],
  };
}
