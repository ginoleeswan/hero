// The top of your profile: you on the left, and your character on the right, looking at you.
// Where all of it goes, worked out before anything is drawn.
import { lightOf, type Light } from '../debate/light';
import { stand, type Standing } from '../debate/stand';
import { FLAME_LINE, fitLine, fitTwoLines, flameWidth } from '../game/fit';

/** Wide enough for your name to be next to your photo, and not under it. */
export const BESIDE = 700;
/** Wide enough for two columns under it. */
export const WIDE = 900;
/** The widest the words go, and how far they are from the edge of that. */
export const MOST = 1240;
export const SIDE = 48;
const PHONE_SIDE = 20;

/** From the edge of the screen to the end of a nose, in heads. */
const NOSE = 1.9;
/** Between two lines of a name, for its size. */
const LEADING = 1.02;
/** Of a head: no smaller than this, however tall the hair. */
const LEAST = 0.74;

export interface NameLines {
  size: number;
  lines: string[];
  /** The box each line is in, and how far each is below the one before. */
  lineHeight: number;
  step: number;
}

/** In two, wherever leaves the shorter long line. */
function halves(words: string): string[] {
  const list = words.trim().split(/\s+/);
  const cuts = list.slice(1).map((_, i) => [list.slice(0, i + 1), list.slice(i + 1)].map((l) => l.join(' '))); // prettier-ignore
  const longest = (pair: string[]) => Math.max(...pair.map(flameWidth));
  return cuts.reduce((a, b) => (longest(b) < longest(a) ? b : a), cuts[0]);
}

/** Your name, all of it, as large as it goes. On two lines if that makes it a lot larger. */
export function nameLines(words: string, width: number, largest: number): NameLines {
  const one = fitLine(words, width, largest);
  const two = fitTwoLines(words, width, largest * 0.86);
  const split = two > one * 1.12 && /\S\s+\S/.test(words);
  const size = Math.max(15, Math.floor(split ? two : one));
  return {
    size,
    lines: split ? halves(words) : [words],
    lineHeight: Math.ceil(size * FLAME_LINE),
    step: Math.round(size * LEADING),
  };
}

export interface StageSpot {
  beside: boolean;
  /** How big their head is, how far down their eyes are, and the end of their nose. */
  head: number;
  eyes: number;
  nose: number;
  /** The lowest anything can go up to: the bar, or the phone's own clock. */
  top: number;
  photo: { x: number; y: number; size: number };
  name: NameLines;
  /** The top of your name, where it is under your photo. */
  words: number;
  /** How wide the words can be. */
  room: number;
  /** There is nothing left of them below here. */
  foot: number;
}

export function stageSpot(
  title: string,
  {
    width,
    top,
    aside,
  }: {
    width: number;
    top: number;
    /** What is beside your name on a phone, and the gap before it. */
    aside: number;
  },
): StageSpot {
  const beside = width >= BESIDE;
  const wide = width >= WIDE;
  if (beside) {
    const head = Math.min(162, Math.max(118, width * 0.122));
    const eyes = Math.round(top + head * 1.24);
    const nose = width - head * NOSE;
    const size = Math.round(head * (wide ? 1.02 : 0.94));
    const x = Math.max(wide ? SIDE : 32, (width - MOST) / 2 + SIDE);
    const left = x + size + (wide ? 36 : 26);
    const room = Math.min(760, nose - left - 24);
    return {
      beside, head, eyes, nose, top, room,
      photo: { x, y: 0, size },
      name: nameLines(title, room, wide ? 76 : 52),
      words: 0,
      foot: Math.round(eyes + head * 1.72),
    }; // prettier-ignore
  }
  const head = Math.round(Math.min(132, width * 0.28));
  const eyes = Math.round(top + head * 0.98);
  const size = Math.round(head * 0.94);
  const name = nameLines(title, width - PHONE_SIDE * 2 - aside, Math.min(46, width * 0.108));
  return {
    beside, head, eyes, top, name,
    nose: width - head * NOSE,
    photo: { x: PHONE_SIDE + 2, y: Math.round(eyes - size * 0.56), size },
    // Two lines start higher, where there is less of them left behind the words.
    words: Math.round(eyes + head * (name.lines.length > 1 ? 1.02 : 1.16)),
    room: width - PHONE_SIDE * 2,
    foot: Math.round(eyes + head * 1.68),
  }; // prettier-ignore
}

/**
 * Where your character stands. Seven in eight were painted running off one side, and the
 * back of the head is not in the picture at all: that side is at the edge of the screen, or
 * past it, where nobody expects to see more. Nobody comes nearer to you than `nose`, and
 * anybody with a lot of hair is a little smaller, so that it stays under the bar.
 */
export function companion(id: string, spot: StageSpot, width: number): Standing | null {
  const at = (size: number) => stand(id, { x: 0, y: spot.eyes, size, looks: 'left' });
  const full = at(spot.head);
  if (!full) return null;
  const tall = (spot.eyes - spot.top + 6) / (spot.eyes - full.y);
  const them = tall < 1 ? (at(spot.head * Math.max(LEAST, tall)) ?? full) : full;
  const edge = width - them.w * 0.985;
  return { ...them, x: Math.max(edge, spot.nose + them.x) };
}

/** What it takes for somebody painted on something dark to be lit at all. */
const BRIGHT = 172;

/** The light behind them. A dull ground is turned up first, or they stand in the dark. */
export function lampOf(ground: string): Light {
  const rgb = [1, 3, 5].map((i) => parseInt(ground.slice(i, i + 2), 16));
  const up = Math.min(1.7, Math.max(1, BRIGHT / Math.max(...rgb, 1)));
  return lightOf(`#${rgb.map((v) => Math.round(Math.min(255, v * up)).toString(16).padStart(2, '0')).join('')}`); // prettier-ignore
}
