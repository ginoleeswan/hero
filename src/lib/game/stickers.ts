// Every character who has been cut out as a sticker. The list is made by
// scripts/game/list-stickers.mjs; the pictures are on Cloudinary, at
// heroStickerUrl(id).
import list from './stickers.json';

export interface StickerInfo {
  /** Width over height. */
  ar: number;
  /** The painting's own background, darkened, for the light behind them. */
  tint: string;
}

const LIST = list as unknown as Record<string, [ar: number, tint: string] | undefined>;

export function stickerOf(id: string): StickerInfo | null {
  const found = LIST[id];
  return found ? { ar: found[0], tint: found[1] } : null;
}
