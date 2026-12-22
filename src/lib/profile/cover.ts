// The profile cover: every hero you have named, as a sticker you can put where
// you like. Pure. The hook keeps what is moved, the component draws it.

export interface CoverBox {
  w: number;
  h: number;
  /** Kept clear for whatever floats over the top and bottom edges. */
  top: number;
  bottom: number;
}

/** The middle of a sticker, in pixels, and the side of the square it sits in. */
export interface CoverSpot {
  x: number;
  y: number;
  tilt: number;
}

export interface CoverLayout {
  size: number;
  spots: CoverSpot[];
}

/** Where a sticker was put, as a share of the cover, so it holds on any screen. */
export interface Placed {
  x: number;
  y: number;
  /** Counts up with every move, so the last one touched is on top. */
  z: number;
}
export type Placements = Record<string, Placed>;

/** How far along the next sticker starts, in stickers. They overlap like a line-up. */
const STEP = 0.7;
const SIDE = 0.05;
const MAX_SIZE = 210;
const TILTS = [-5, 3, -2, 5, -4, 2, 4, -3];

const rowsFor = (n: number, rows: number): number[] => {
  const front = Math.ceil(n / rows);
  return rows === 1 ? [n] : [n - front, front];
};

function sizeFor(n: number, rows: number, box: CoverBox): number {
  const widest = Math.max(...rowsFor(n, rows));
  // The back row stands half a sticker offset, so it needs that much more room.
  const span = 1 + (widest - 1) * STEP;
  const wide = (box.w * (1 - 2 * SIDE)) / span;
  const tall = (box.h - box.top - box.bottom) / (rows === 1 ? 1 : 1.62);
  return Math.min(wide, tall, MAX_SIZE);
}

/** How many still read as faces rather than as a crowd. */
export const coverRoom = (w: number): number => (w < 480 ? 9 : w < 900 ? 13 : 17);

/**
 * The line-up before anybody moves anything: one row, or two like a team
 * photo, whichever lets the stickers be bigger. Centred, so it balances with any
 * number of them.
 */
export function coverLayout(n: number, box: CoverBox): CoverLayout {
  if (n <= 0) return { size: 0, spots: [] };
  const one = sizeFor(n, 1, box);
  const two = n > 2 ? sizeFor(n, 2, box) : 0;
  const rows = two > one ? 2 : 1;
  const size = Math.max(one, two);
  const midY = (box.top + box.h - box.bottom) / 2;
  const counts = rowsFor(n, rows);
  const spots: CoverSpot[] = [];
  counts.forEach((count, row) => {
    const y = rows === 1 ? midY : midY + (row === 0 ? -0.31 : 0.31) * size;
    for (let i = 0; i < count; i++) {
      const k = spots.length;
      spots.push({
        x: box.w / 2 + (i - (count - 1) / 2) * STEP * size,
        // A little up and down, so a line of stickers is not a line of stamps.
        y: y + (i % 2 === 0 ? 0.025 : -0.025) * size,
        tilt: TILTS[k % TILTS.length],
      });
    }
  });
  return { size, spots };
}

/** Never let one be dragged somewhere it cannot be picked up again. */
export function holdInside(x: number, y: number, size: number, box: CoverBox) {
  const edge = size * 0.3;
  const highest = box.top + size * 0.4;
  return {
    x: Math.min(box.w - edge, Math.max(edge, x)),
    y: Math.max(highest, Math.min(box.h - edge, y)),
  };
}

export function place(all: Placements, id: string, at: { x: number; y: number }): Placements {
  const top = Object.values(all).reduce((max, p) => Math.max(max, p.z), 0);
  return { ...all, [id]: { x: at.x, y: at.y, z: top + 1 } };
}

const isPlaced = (v: unknown): v is Placed => {
  const p = v as Placed | null;
  return !!p && [p.x, p.y, p.z].every((n) => typeof n === 'number' && Number.isFinite(n));
};

export function parsePlacements(raw: string | null): Placements {
  if (!raw) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return {};
    return Object.fromEntries(Object.entries(value).filter(([, v]) => isPlaced(v)));
  } catch {
    return {};
  }
}
