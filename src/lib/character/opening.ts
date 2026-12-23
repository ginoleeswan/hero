// The first screen of a character's page: where everything on it goes, worked out before any
// of it is drawn. With room for both they are on the right with their name on the left, stood
// the way they are on a profile. On a phone it is their painting, and their name comes up over
// the end of it. Either way there is something of the page to see underneath.
import { nameLines, type NameLines, type StageSpot } from '../profile/stage';

/** Wide enough for the words to be next to them. */
export const BESIDE = 700;
export const WIDE = 900;
/** The widest the words go, which is the same as everything under them. */
const MOST = 1184;

/** Over the eyes, and under them to where the sheet comes up, in heads. */
const ABOVE = 1.24;
const BELOW = 1.62;
/** From the edge of the screen to the end of a nose. */
const NOSE = 1.95;

export interface Opening {
  beside: boolean;
  /** How far in from the side the words are. */
  edge: number;
  /** How wide they can be. */
  room: number;
  name: NameLines;
  /** All of it, where there is only so much of it to have. */
  height: number;
  /** Where they stand, when there is a cut-out of them. */
  spot: StageSpot;
  /** The picture of them: the whole width of a phone, or a frame when nobody has cut them out. */
  art: { x: number; y: number; w: number; h: number };
}

const between = (v: number, least: number, most: number) => Math.min(most, Math.max(least, v));

export function openingOf(
  title: string,
  { width, height, top }: { width: number; height: number; top: number },
): Opening {
  const beside = width >= BESIDE;
  if (!beside) {
    const h = Math.round(between(width * 1.22, 260, Math.max(300, height * 0.58)));
    const name = nameLines(title, width - 40, Math.min(58, width * 0.142));
    return {
      beside,
      edge: 20,
      room: width - 40,
      name,
      height: h,
      spot: { beside, head: 0, eyes: 0, nose: 0, top, photo: { x: 0, y: 0, size: 0 }, name, words: 0, room: 0, foot: h },
      art: { x: 0, y: 0, w: width, h },
    }; // prettier-ignore
  }
  const wide = width >= WIDE;
  const edge = Math.max(width >= 1200 ? 48 : 40, (width - MOST) / 2);
  const head = Math.round(
    between((height * 0.8 - top) / (ABOVE + BELOW), 132, Math.min(232, width * 0.165)),
  );
  const eyes = Math.round(top + head * ABOVE);
  const nose = width - head * NOSE;
  const foot = Math.round(eyes + head * BELOW);
  const room = Math.round(Math.min(700, nose - edge - 28));
  const name = nameLines(title, room, wide ? 104 : 60);
  const frame = { w: Math.round(head * 2.2), h: Math.round(foot - top - 44) };
  return {
    beside,
    edge,
    room,
    name,
    height: foot,
    spot: { beside, head, eyes, nose, top, photo: { x: 0, y: 0, size: 0 }, name, words: 0, room, foot },
    art: { x: width - edge - frame.w, y: top + 12, ...frame },
  }; // prettier-ignore
}
