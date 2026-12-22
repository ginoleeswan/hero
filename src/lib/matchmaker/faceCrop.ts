// Where somebody goes on a card, so that it is a card of a face: every head the
// same size, every pair of eyes on the same line, and nothing cut off the top of
// a hat or the end of a nose.
//
// It is the figure cut out of their painting, on that painting's own ground, so
// the head can go exactly where it belongs however tightly it was painted, and
// so that whoever flies to the stage is whoever was on the card. Somebody who has
// not been cut out is the painting itself, as near to the same as it reaches.
//
// The measurements are the ones two paintings are framed with when they fight.
// What they mean is in debate/painting.ts.
import cutouts from '../debate/cutouts.json';
import faces from '../debate/faces.json';
import { TRIM } from '../debate/painting';
import { figureOf } from '../game/figures';

type Face = [
  nose: number,
  eyes: number,
  size: number,
  shape: number,
  ground: string,
  x?: number,
  y?: number,
];
type Cutout = [left: number, top: number, width: number, height: number];
const FACES = faces as unknown as Record<string, Face | undefined>;
const CUTOUTS = cutouts as unknown as Record<string, Cutout | undefined>;

export interface FaceCrop {
  art: 'figure' | 'painting';
  /** The whole picture, on the card. Some of it is off the edges. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Painted looking left, where everybody else looks right. */
  mirror: boolean;
}

/** All of these are shares of the card. The eyes, and how far down a hat can push them. */
const EYES = { at: 0.47, hat: 0.52, ears: 0.6 };
/** The size of a face, and how small one gets to make room for what is on top of it. */
const FACE = { size: 0.37, hat: 0.3 };
/** Left clear above the tallest hat. */
const ROOM = 0.035;
/** Where the end of a nose can be. They look to the right, so there is room to. */
const NOSE = [0.76, 0.86] as const;
/** From the eyes to the top of the hair, when nobody has measured it. */
const CROWN = 1.03;
/** Somebody painted right up to the edge fades out there, so it goes off the card. */
const FADE = 0.07;
/** The most anybody's eyes are moved up, to keep the top edge of a painting off the card. */
const LIFT = 0.08;
/** This near the top of their painting, they were cut off by it. */
const EDGE = 0.006;
/** How much of a tall card's extra height is above the head. */
const ABOVE = 0.45;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The colour behind them in their painting, or null when there was none to see. */
export const groundOf = (id: string): string | null => FACES[id]?.[4] || null;

/** Null for somebody whose face has not been measured. */
export function faceCrop(
  id: string,
  width: number,
  height: number,
  cutOut: boolean = figureOf(id) !== null,
): FaceCrop | null {
  const face = FACES[id];
  if (!face) return null;
  const [at, eyes, size, shape] = face.slice(0, 4).map((v) => Number(v) / 1000);
  const mirror = at < 0;
  const nose = mirror ? 1 + at : at;
  const cut = CUTOUTS[id]?.map((v) => v / 1000);
  if (cut && mirror) cut[0] = 1 - cut[0] - cut[2];
  const [left, top, across, down] = cut ?? [0, Math.max(0, eyes - size * CROWN), 1, 1];

  // A card that is not square is a square one with the rest of it shared out.
  const unit = Math.min(width, height);
  const above = ((height - unit) / unit) * ABOVE;
  const beside = (width - unit) / unit / 2;
  const floor = height / unit - above;

  // A tall hat lowers the eyes a little, then makes for a smaller head, then
  // lowers them again. Hardly anybody gets past the first of those.
  const figure = cutOut && cut !== undefined;
  const crown = (eyes - top) / size;
  // Some were cut off by the top of their painting too. That flat edge goes
  // exactly on the edge of the card, where it is not an edge any more.
  const flat = figure && top < EDGE;
  const room = flat ? -above : ROOM;
  let line = EYES.at;
  let head = FACE.size;
  const over = () => crown * head + room > line;
  if (over()) line = Math.min(EYES.hat, crown * head + room);
  if (over()) head = Math.max(FACE.hat, (line - room) / crown);
  if (over()) line = Math.min(EYES.ears, crown * head + room);
  if (over()) head = (line - room) / crown;
  if (flat) {
    line = clamp(crown * head - above, line - LIFT, line);
    head = Math.max(head, (line + above) / crown);
  }
  let tall = head / size;

  const trim = { x: (face[5] ?? 0) / 1000 || TRIM.x, y: (face[6] ?? 0) / 1000 || TRIM.y };
  // Whatever happens above, their shoulders reach the bottom of the card.
  const base = figure ? Math.min(0.98, top + down) : 1 - trim.y;
  const under = Math.max(0.1, base - eyes);
  const reach = (floor - line) / under;
  if (reach > tall) {
    tall = reach;
    if (figure && !flat && (eyes - top) * tall + room > line) {
      // Painted so close that they only just fit from hat to shoulders, so they
      // are stood exactly between the two.
      line = ((eyes - top) * floor + room * under) / (eyes - top + under);
      tall = (floor - line) / under;
    }
  }

  let x: number;
  if (figure) {
    const span = (nose - left) * shape * tall;
    const tip = left < 0.03 ? span - FADE : 0.5 + span / 2;
    x = clamp(tip, ...NOSE) - nose * shape * tall;
  } else {
    // All of the card has to be painting, and none of it the painting's own edge.
    tall = Math.max(tall, width / unit / (shape * (1 - trim.x * 2)));
    line = Math.min(line, Math.max(line - LIFT, (eyes - trim.y) * tall - above));
    tall = Math.max(tall, (line + above) / Math.max(0.05, eyes - trim.y));
    const wide = shape * tall;
    const edges = [1 + beside - wide * (1 - trim.x), -beside - wide * trim.x];
    x = clamp(NOSE[1] - nose * wide, edges[0], edges[1]);
  }
  const box = {
    x: (x + beside) * unit,
    y: (line + above - eyes * tall) * unit,
    w: shape * tall * unit,
    h: tall * unit,
  };
  if (!figure) return { art: 'painting', ...box, mirror };
  return {
    art: 'figure',
    x: box.x + left * box.w,
    y: box.y + top * box.h,
    w: across * box.w,
    h: down * box.h,
    mirror,
  };
}
