// The sticker album: one entry per packet opened, keyed by its date. Pure, the
// hook persists what these return. Kept on the device, like the streak, so it
// works for someone who has never signed in.
import type { Finish } from './packetRules';

export interface AlbumEntry {
  heroId: string;
  /** Null when the packet was opened without naming the hero: no sticker, but no longer sealed. */
  finish: Finish | null;
}

export type Album = Record<string, AlbumEntry>;

/** Add a packet. The first result for a date stands, so a replay cannot upgrade it. */
export const addToAlbum = (album: Album, date: string, entry: AlbumEntry): Album =>
  album[date] ? album : { ...album, [date]: entry };

export const stickersIn = (album: Album): number =>
  Object.values(album).filter((e) => e.finish !== null).length;

/** Anything unreadable is an empty album rather than a crash on the way in. */
export function parseAlbum(raw: string | null): Album {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Album) : {};
  } catch {
    return {};
  }
}
