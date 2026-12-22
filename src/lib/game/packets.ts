// The daily packet's data: who is inside each day's packet, the five clue
// stickers on the front of it, and every name a player may type.
//
// It ships with the app as one lazily-loaded JSON file rather than coming from
// the database. The game is honour-system either way (the old RPC returned the
// answer too), and a local file means the packet is on screen the moment the
// page is, works offline, and gives every day a FIXED answer. The old daily
// picked from "the 500 most famous heroes" at request time, so a re-rating or a
// new import silently changed what past puzzles had been.
//
// How the file is made, and how to change it: docs/features/dailies-and-streaks.md.

import { CLUE_TEXTURE } from './packetLayout';
import { pixelsFor } from './pictureSize';

/** The five stickers, in the order a wrong guess takes them: least telling first. */
export const CLUE_KINDS = ['era', 'home', 'origin', 'weakness', 'signature'] as const;
export type ClueKind = (typeof CLUE_KINDS)[number];

/** g = hero, b = villain, n = neither. */
export type Side = 'g' | 'b' | 'n';

/** Anyone who can be typed in as a guess. */
export interface CastMember {
  name: string;
  /** Real names and nicknames, so "Peter Parker" finds Spider-Man. */
  also?: string;
  world: string;
  side: Side;
  /** heroes.power_rating, rounded. */
  power: number;
}

/** Someone who can be inside a packet. */
export interface PacketHero extends CastMember {
  id: string;
  /** Cloudinary path of the painting, after `/upload/`. */
  art: string;
  /** Face box as fractions of the painting: x, y, width, height. */
  face: [number, number, number, number];
  /** The part of the painting inside its white print margin, when it has one. */
  trim?: [number, number, number, number];
  /** The painting's own background, darkened, for the screen behind the winner. */
  tint: string;
  /** [sticker name, sentence], in CLUE_KINDS order. */
  clues: [string, string][];
}

export interface PacketData {
  /** The date of `order[0]`, and the oldest packet anyone can open. */
  first: string;
  /** Index into `heroes` for each day from `first`. */
  order: number[];
  heroes: PacketHero[];
  /** Names that can be guessed but are never the answer. */
  others: CastMember[];
}

const DAY_MS = 86_400_000;
/** Packet No. 1. The old daily's numbering, kept so nobody's No. 1,087 changes. */
const EPOCH = Date.UTC(2024, 0, 1);

const toUtc = (date: string): number => {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

/** Today, on the UTC calendar every daily in the app is anchored to. */
export const packetToday = (now: number = Date.now()): string =>
  new Date(now).toISOString().slice(0, 10);

export const packetNumber = (date: string): number =>
  Math.round((toUtc(date) - EPOCH) / DAY_MS) + 1;

export const packetDate = (number: number): string =>
  new Date(EPOCH + (number - 1) * DAY_MS).toISOString().slice(0, 10);

/** Milliseconds until the next packet lands. */
export const untilNextPacket = (now: number = Date.now()): number => DAY_MS - (now % DAY_MS);

/**
 * Who is inside `date`'s packet. Null before the first one. Past the end of the
 * schedule it starts over, so the game never runs dry if nobody extends it.
 */
export function heroForDate(data: PacketData, date: string): PacketHero | null {
  const day = Math.round((toUtc(date) - toUtc(data.first)) / DAY_MS);
  if (!Number.isFinite(day) || day < 0) return null;
  return data.heroes[data.order[day % data.order.length]] ?? null;
}

let loading: Promise<PacketData> | null = null;

/** The whole file, loaded once. A failed load is not remembered, so it can be retried. */
export function loadPackets(): Promise<PacketData> {
  loading ??= import('./packetData')
    .then((m) => m.packetData)
    .catch((err: unknown) => {
      loading = null;
      throw err;
    });
  return loading;
}

export const CLOUD = 'https://res.cloudinary.com/dgrsb5o4p/image/upload';

/** The painting, wide enough for a packet on a large display. */
export const paintingUrl = (hero: PacketHero, width = 900): string =>
  `${CLOUD}/f_auto,q_auto,w_${width}/${hero.art}`;

/** Never bigger than it was cut: enlarging one is more to download and no sharper. */
const sticker = (kind: 'hero' | 'clue', name: string, pixels: number): string =>
  `${CLOUD}/f_webp,q_auto,c_limit,w_${pixels}/game-stickers/sharp/${kind}/${encodeURIComponent(name)}`;

/** The character, die-cut from the painting. `points` is how wide it is shown. */
export const heroStickerUrl = (id: string, points: number): string =>
  sticker('hero', id, pixelsFor(points));

/** A clue sticker. `points` is how wide it is shown. */
export const clueStickerUrl = (name: string, points: number): string =>
  sticker('clue', name, pixelsFor(points));

/** A clue sticker to be drawn in 3D, where it is bent and held up close. */
export const clueTextureUrl = (name: string): string => sticker('clue', name, CLUE_TEXTURE);
