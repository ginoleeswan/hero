// Every character who has been cut out of their painting, with no border: who
// stands on the battle stage. The list is made by scripts/game/list-figures.mjs;
// the pictures are on Cloudinary. The bordered ones, for collecting, are
// heroStickerUrl in packets.ts.
import list from './figures.json';
import { CLOUD } from './packets';
import { pixelsFor } from './pictureSize';

export interface Figure {
  /** Width over height. */
  ar: number;
  /** The painting's own background, darkened, for the light behind them. */
  tint: string;
}

const LIST = list as unknown as Record<string, [ar: number, tint: string] | undefined>;

export function figureOf(id: string): Figure | null {
  const found = LIST[id];
  return found ? { ar: found[0], tint: found[1] } : null;
}

/** `points` is how wide it is shown. Without it, as wide as anybody ever is. */
export const figureUrl = (id: string, points = 320): string =>
  `${CLOUD}/f_webp,q_auto,c_limit,w_${pixelsFor(points)}/game-figures/hero/${encodeURIComponent(id)}`;
