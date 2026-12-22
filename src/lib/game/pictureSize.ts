// How big a copy of a sticker to ask the image host for: enough for every pixel it
// covers and a little over, and no more. Whoever shows one says how wide it is shown,
// in points, and never a number of pixels, which is right on one screen and blurred on
// the next.
//
// This asks the screen, and a page made ahead of time has none. That is safe because
// the web build only makes the outline of a page ahead of time and the browser draws
// what is in it. If stickers are ever in that first HTML they need one width for
// everybody, or React keeps the wrong one: see paintingWidth.
import { PixelRatio } from 'react-native';

/** A few widths the host can keep, rather than one for every screen. */
const WIDTHS = [160, 240, 360, 480, 640, 900, 1280];
/** Past three to a point nobody can tell, and it is a lot more to download. */
const MOST_PER_POINT = 3;
/** Stickers are stuck on at an angle, and turning a picture that has only just enough
 *  pixels softens it. */
const TO_SPARE = 1.25;

export function pixelsFor(points: number): number {
  const want = points * TO_SPARE * Math.min(MOST_PER_POINT, Math.max(1, PixelRatio.get()));
  return WIDTHS.find((w) => w >= want) ?? WIDTHS[WIDTHS.length - 1];
}
