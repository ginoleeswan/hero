// How a painting hangs in a frame: whole, in its own background, with the head where you
// look for one. It is the one way everybody can be shown, cut out or not, and there is
// nothing behind it to run out.
import { hasRealArt } from '../../constants/heroImages';
import faces from '../debate/faces.json';
import { paintingOf, paintingWidth, TRIM } from '../debate/painting';
import type { Box } from '../game/packetLayout';
import { CLOUD } from '../game/packets';
import { faceCrop } from '../matchmaker/faceCrop';
import held from './held.json';

type Face = [nose: number, eyes: number, size: number, shape: number, ground: string, x?: number, y?: number]; // prettier-ignore
const FACES = faces as unknown as Record<string, Face | undefined>;
/** Paintings with somebody else's name on them, and the ordinary picture to show instead. */
const HELD = held as Record<string, string | undefined>;
export const isHeld = (id: string): boolean => id in HELD;

export interface Picture {
  uri: string;
  /** One of ours, so it is known where the face is. */
  painted: boolean;
}

/** Our own copy of a painting. It costs nothing, and there is one of everybody who has no `art`. */
export const ourPainting = (id: string): string =>
  `/backup/painting/${encodeURIComponent(id)}.avif`;

/** Null when there is no picture of them. `points` is how wide it will be. */
export function pictureFor(
  { id, art }: { id: string; art?: string | null },
  points: number,
): Picture | null {
  const instead = HELD[id];
  if (instead) return { uri: instead, painted: false };
  // Everybody who has been measured has been copied, whatever else is known about them.
  if (!art || FACES[id]) return { uri: ourPainting(id), painted: true };
  if (!hasRealArt(art)) return null;
  const painted = art.startsWith(CLOUD);
  return { uri: painted ? (paintingOf({ art }, paintingWidth(points)) ?? art) : art, painted };
}

/** The least a face is of how tall the frame is, and the most a painting is enlarged for it. */
const LEAST = 0.29;
const MOST = 1.75;
/** Where their eyes and the middle of their head go, as near as the painting reaches. */
const EYES = 0.42;
/** In a frame wider than it is tall, or the top of their head is off it. */
const EYES_WIDE = 0.54;
const MIDDLE = 0.49;
/** From the nose back to the middle of the head, in faces. */
const BACK = 0.72;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The whole painting, in a frame this size. Some of it is off the edges, and so is any border
 * it was painted with. Null for somebody nobody has measured, who fills it from the top.
 */
export function hang(id: string, width: number, height: number): Box | null {
  const face = FACES[id];
  if (!face) return null;
  const [at, eyes, size, shape] = face.slice(0, 4).map((v) => Number(v) / 1000);
  const trim = { x: (face[5] ?? 0) / 1000 || TRIM.x, y: (face[6] ?? 0) / 1000 || TRIM.y };
  const covers = Math.max(height / (1 - trim.y * 2), width / (shape * (1 - trim.x * 2)));
  const h = Math.min(Math.max(covers, (height * LEAST) / size), covers * MOST);
  const w = shape * h;
  const back = (BACK * size) / shape;
  const middle = at < 0 ? 1 + at + back : at - back;
  return {
    x: clamp(MIDDLE * width - middle * w, width - w * (1 - trim.x), -w * trim.x),
    y: clamp(
      (width > height ? EYES_WIDE : EYES) * height - eyes * h,
      height - h * (1 - trim.y),
      -h * trim.y,
    ),
    w,
    h,
  };
}

/** The same for a small one, which is nearly all face. */
export function closeUp(id: string, width: number, height: number): Box | null {
  const crop = faceCrop(id, width, height, false);
  return crop && { x: crop.x, y: crop.y, w: crop.w, h: crop.h };
}
