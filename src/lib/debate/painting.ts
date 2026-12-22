// How two paintings are framed so that they share a picture: heads the same size,
// eyes level, and both noses the same way back from the edge between them.
import { hasRealArt, withCloudinaryTransform } from '../../constants/heroImages';
import type { Fighter } from '../clash/clash';
import type { Box } from '../game/packetLayout';
import cutouts from './cutouts.json';
import faces from './faces.json';

/** How far the edge between them leans, for its height. */
const LEAN = 0.15;
export const leanOf = (width: number, height: number): number =>
  Math.min(height * LEAN, width * 0.14);

/** A painted VS's width for its height: every one was cut to the same frame. */
export const VS_SHAPE = 678 / 720;
/** Slapped on at an angle, in degrees, which also brings its bolt nearer upright. */
export const VS_TILT = -7;
/** Where the bolt comes to a point, and the width of the white there, on all five. */
const TIP = { x: 0.69, y: 0.035, white: 0.056 };

/** The VS, `w` wide on the centre line, with its lowest point on `floor`. */
export function vsBox(width: number, w: number, floor: number): Box {
  const h = w / VS_SHAPE;
  return { x: (width - w) / 2, y: floor - h, w, h };
}

/** The top of the bolt of a VS sitting in this box, and how thick its border is there. */
export function tipOf({ x, y, w, h }: Box) {
  const turn = (VS_TILT * Math.PI) / 180;
  const [dx, dy] = [(TIP.x - 0.5) * w, (TIP.y - 0.5) * h];
  return {
    x: x + w / 2 + dx * Math.cos(turn) - dy * Math.sin(turn),
    y: y + h / 2 + dx * Math.sin(turn) + dy * Math.cos(turn),
    white: TIP.white * w,
  };
}

/** How far to move the edge so that it runs straight into the point of the bolt. */
export function seamShift(width: number, height: number, seat: Box | null): number {
  if (!seat) return 0;
  const tip = tipOf(seat);
  return tip.x - width / 2 - leanOf(width, height) * (0.5 - tip.y / height);
}

/** How wide the space for each painting is. */
export const paintingSpan = (width: number, height: number, shift: number): number =>
  width / 2 + leanOf(width, height) / 2 + Math.abs(shift) + 6;

type Face = [
  nose: number,
  eyes: number,
  size: number,
  shape: number,
  ground: string,
  x?: number,
  y?: number,
];
const FACES = faces as unknown as Record<string, Face | undefined>;
/** Never shown, off each side and off the top and bottom. A few have a white border, and lose more. */
export const TRIM = { x: 0.03, y: 0.02 };
type Cutout = [left: number, top: number, width: number, height: number];
/** Where in their painting each figure was cut from. Without one, a head stays in the frame. */
const CUTOUTS = cutouts as unknown as Record<string, Cutout | undefined>;
/** From the eyes to the chin, as a share of the size of the face. */
const CHIN = 1.15;
/** And from the eyes up to the top of the forehead. */
const BROW = 0.7;
/** A chin is beside the VS, not behind it, so in a frame it can come down this much past the top. */
const BESIDE = 0.08;
/** The most one of them is moved off the other's eye line to come out over the top. */
const NUDGE = 0.08;
/** Where the eyes want to be, so that two people look at each other. */
const EYE_LINE = 0.4;
/** The most a painting is enlarged to match the other one's head. */
const MOST = 1.7;

/** A figure that starts this near the edge of its painting runs off it. */
const CUT_OFF = 0.02;
/** What paintingSpan has to spare. */
const SLACK = 6;

/** Where a painting goes in its space, less what is trimmed off it. */
export interface Frame {
  /** From the edge the two share. Less than nothing if it runs past. */
  inset: number;
  top: number;
  width: number;
  height: number;
  trim: typeof TRIM;
  /** The colour behind them, or nothing if there was none to see. */
  ground: string;
  /** Painted facing left, where everybody else faces right. */
  leftward: boolean;
  /** The figure alone, to lie exactly on top of itself: null if there is not one. */
  figure: Pick<Frame, 'inset' | 'top' | 'width' | 'height'> | null;
}

/**
 * Both frames. Null for somebody whose face is not known, who fills the space.
 * `clear` is how far down the picture the VS starts: nobody's mouth goes below.
 */
export function framePair(
  ids: readonly [string, string],
  width: number,
  height: number,
  shift: number,
  clear: number,
  /** How far heads can come out over the top. */
  pop = 0,
  /** Left above the paintings for the colour behind them to carry on into. */
  air = 0,
): [Frame | null, Frame | null] {
  const lean = leanOf(width, height);
  const gap = Math.min(26, Math.max(10, width * (air > 0 ? 0.05 : 0.03)));
  const known = ids.map((id, i) => {
    const face = FACES[id];
    if (!face) return null;
    const [at, eyes, size, shape] = face.slice(0, 4).map((v) => Number(v) / 1000);
    const [ground, x, y] = [
      face[4],
      (face[5] ?? 0) / 1000 || TRIM.x,
      (face[6] ?? 0) / 1000 || TRIM.y,
    ];
    const leftward = at < 0;
    const nose = leftward ? 1 + at : at;
    const cut = CUTOUTS[id]?.map((v) => v / 1000);
    if (cut && leftward) cut[0] = 1 - cut[0] - cut[2];
    const trim = { x, y };
    // Noses are about half way down, where the edge is half way across its lean.
    const back = lean * 0.5 + gap;
    const reach = width / 2 + lean / 2 + (i === 0 ? shift : -shift);
    const covers = (height - air) / (1 - y * 2);
    const least = Math.max(covers, (reach - back) / (shape * Math.max(0.3, nose - x)));
    // From the top of their hair to their chin, with the room there is for it. With
    // none above the picture, hair can go off the top, but not the forehead.
    const fits =
      pop > 0
        ? cut
          ? (pop + height * Math.min(1, clear + BESIDE)) / (eyes - cut[1] + size * CHIN)
          : least
        : (height * clear - air) / (size * (BROW + CHIN));
    return { nose, eyes, size, shape, trim, ground, leftward, back, least, covers, fits, cut };
  });
  const heads = (tall: 'least' | 'covers' | 'fits') =>
    known.flatMap((k) => (k ? [k[tall] * k.size] : []));
  // As big as fills the space, unless that hides somebody's chin.
  const head = Math.max(
    0,
    ...heads('covers'),
    Math.min(Math.max(...heads('least')), ...heads('fits')),
  );
  const sized = known.map((k) => k && { ...k, tall: Math.min(head / k.size, k.least * MOST) });
  const low = sized.map((k) => (k ? height - (1 - k.trim.y - k.eyes) * k.tall : 0));
  const high = sized.map((k) => (k ? air + (k.eyes - k.trim.y) * k.tall : height));
  const crowns = sized.flatMap((k) => (pop > 0 && k?.cut ? [(k.eyes - k.cut[1]) * k.tall] : []));
  // Both heads out over the top if they can be, and neither by more than there is.
  const out =
    crowns.length > 0 ? Math.min(...crowns) - pop * 0.45 : air + (height - air) * EYE_LINE;
  low.push(...crowns.map((c) => c - pop));
  const want = Math.min(air + (height - air) * EYE_LINE, height * clear - head * 0.85, out);
  const level = Math.min(Math.min(...high), Math.max(Math.max(...low), want));
  // Most of them were painted with the back of the head cut off. Smaller than their
  // space, that would show as a straight line through the hair, so both stand back
  // until it is on the outside edge. Not so far that a nose sees its own reflection.
  const aside = Math.max(
    0,
    ...sized.map((k, i) => {
      if (!k?.cut || k.cut[0] > CUT_OFF) return 0;
      const across = k.shape * k.tall;
      const reach = width / 2 + lean / 2 + (i === 0 ? shift : -shift);
      return reach + SLACK - (k.back + (k.nose - k.trim.x) * across);
    }),
  );
  const most = Math.min(
    ...sized.map((k) => (k ? (1 - k.nose - k.trim.x) * k.shape * k.tall * 1.9 - k.back : Infinity)),
  );
  const stand = Math.max(0, Math.min(aside, most));
  const [a, b] = sized.map((k, i) => {
    if (!k) return null;
    // Somebody with little above the eyes would only just not reach the top: up a bit.
    const crown = k.cut && pop > 0 ? (k.eyes - k.cut[1]) * k.tall : level;
    const short = Math.min(height * NUDGE, Math.max(0, level - (crown - pop * 0.4)));
    // And with a tall hat or a lot of hair, down a bit, or too much of it is lost.
    const tall = Math.min(height * NUDGE * 1.5, Math.max(0, crown - pop - level));
    const at = pop > 0 ? level - short + tall : level;
    const eyes = Math.min(high[i], Math.max(low[i], at));
    const across = k.shape * k.tall;
    const inset = k.back + stand - (1 - k.nose) * across;
    const top = eyes - k.eyes * k.tall;
    const [x, y, w, h] = k.cut ?? [];
    return {
      inset: inset + k.trim.x * across,
      top: top + k.trim.y * k.tall,
      width: across * (1 - k.trim.x * 2),
      height: k.tall * (1 - k.trim.y * 2),
      trim: k.trim,
      ground: k.ground,
      leftward: k.leftward,
      figure:
        (pop > 0 || air > 0) && k.cut
          ? {
              inset: inset + (1 - x - w) * across,
              top: top + y * k.tall,
              width: w * across,
              height: h * k.tall,
            }
          : null,
    };
  });
  return [a, b];
}

/**
 * How much of the outside of the picture is left bare behind a head that was painted
 * with the back of it cut off, which shows as a straight line down through the hair.
 */
export function cutShowing(
  ids: readonly [string, string],
  width: number,
  height: number,
  seat: Box,
  pop: number,
): number {
  const shift = seamShift(width, height, seat);
  const frames = framePair(ids, width, height, shift, tipOf(seat).y / height, pop);
  return Math.max(
    0,
    ...frames.map((f, i) => {
      const cut = CUTOUTS[ids[i]];
      if (!f || !cut) return 0;
      const from = (f.leftward ? 1000 - cut[0] - cut[2] : cut[0]) / 1000;
      const reach = (width + leanOf(width, height)) / 2 + (i === 0 ? shift : -shift);
      return from > CUT_OFF ? 0 : reach - f.inset - f.width;
    }),
  );
}

/** A few widths the image host can keep, rather than one for every screen. */
const WIDTHS = [240, 360, 480, 640, 900, 1200];
export const paintingWidth = (points: number): number =>
  WIDTHS.find((w) => w >= points * 1.5) ?? 1200;

/** Null when there is no picture of them worth showing. */
export const paintingOf = ({ art }: Pick<Fighter, 'art'>, width: number): string | null =>
  art && hasRealArt(art) ? withCloudinaryTransform(art, width) : null;
