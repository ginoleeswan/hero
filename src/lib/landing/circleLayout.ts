// Where everything goes in the favourite scene: them at the edge of the screen looking in,
// and in front of them their name, the field, and whoever is around them. The words end where
// the field starts, so what changes with every step grows upwards, and nothing that can be
// tapped ever moves.
import { FLAME_LINE, fitLine } from '../game/fit';

export interface CircleLayout {
  /** Beside them. Otherwise it goes above them and below. */
  wide: boolean;
  /** Everybody in one row, both sides next to each other. */
  row: boolean;
  head: number;
  eyes: number;
  /** Of the stage they stand on. */
  stage: number;
  /** For the words, from the left of the screen. */
  left: number;
  room: number;
  /** Left clear under them, so that it is all in the middle of the stage. */
  foot: number;
  title: { size: number; leading: number; step: number };
  /** A picture of somebody around them. */
  tile: number;
  /** Between two of them, and between the two sides. */
  gap: number;
  apart: number;
}

/** From the edge of the screen to where the words can start, in heads. */
const CLEAR = 3.25;
/** From their eyes to where there is nothing left of them. */
const BUST = 1.72;
const EDGE = { wide: 64, tall: 20 };
const TILE = { least: 84, most: 112, tall: 92 };
/** The name under a picture, and what they are. */
export const UNDER = 44;
/** Above each side, and the most the words, the field and what is round them come to. */
export const OVER = 28;

export function circleLayout({
  width,
  height,
  title,
}: {
  width: number;
  /** The window's. */
  height: number;
  title: string;
}): CircleLayout {
  const wide = width >= 900;
  const head = wide
    ? Math.max(130, Math.min(height * 0.24, width * 0.142))
    : Math.min(height * 0.19, width * 0.33);
  const edge = wide ? EDGE.wide : EDGE.tall;
  const room = Math.floor(width - edge - (wide ? head * CLEAR : edge));
  const largest = wide ? head * 0.64 : Math.min(60, head * 0.45);
  const size = Math.floor(fitLine(title, room, largest));
  const [gap, apart] = wide ? [12, 32] : [10, 24];
  const six = (room - gap * 4 - apart) / 6;
  const row = !wide || six >= TILE.least;
  const tile = Math.floor(
    !wide ? TILE.tall : row ? Math.min(TILE.most, six) : Math.min(TILE.most, (room - gap * 2) / 3),
  );
  // A long name is smaller, and has as much room as a short one.
  const step = Math.ceil(largest * FLAME_LINE);
  // On a phone the name and the field are above their hair.
  const hair = wide ? head * 2 + 8 : 24 + step + 12 + 52 + 14 + head * 1.25;
  const people = (OVER + tile + UNDER) * (row ? 1 : 2) + (row ? 0 : 18);
  // The name, two or three lines under it, the field and the people.
  const all = step + 78 + 24 + 52 + 24 + people;
  const stage = Math.round(Math.max(hair + head * BUST, wide ? all + 72 : 0));
  const eyes = Math.round(wide ? hair + (stage - hair - head * BUST) * 0.4 : hair);
  const foot = Math.round((stage - all) / 2);
  return { wide, row, head, eyes, stage, foot, left: edge, room, title: { size, leading: Math.ceil(size * FLAME_LINE), step }, tile, gap, apart }; // prettier-ignore
}
