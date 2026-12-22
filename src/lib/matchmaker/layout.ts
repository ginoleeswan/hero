// Where everything on the fight builder goes, as numbers, so that the balance is
// something a test can check (the packet and the team battle do the same).
//
// While you are picking, the deck has the thumb's half of a phone and the fight
// stands on top of it. On a wide screen it is the old arcade arrangement: the
// two fighters as tall as the page, and the roster between them. Once every seat
// is taken the deck is gone and the two sides have the whole page.
import { groupShot, type Placed } from '../clash/clashLayout';
import { VS_SHAPE } from '../debate/painting';
import { isWide, type Box } from '../game/packetLayout';
import type { Side, Size } from './types';

export interface BuildLayoutInput {
  width: number;
  height: number;
  /** Already taken at the top: the site header, or the notch. */
  top: number;
  /** The home indicator. */
  bottom: number;
  size: Size;
  turn: Side;
  /** Everybody is here, so this is the poster. */
  full: boolean;
  /** The on-screen keyboard is up and has taken half of the page. */
  keyboard: boolean;
}

export interface BuildLayout {
  wide: boolean;
  tool: Box;
  sizes: Box;
  /** The one sentence that says what to do. Gone once there is nothing left to do. */
  title: (Box & { size: number }) | null;
  /** Each side's ground: where its light is, and where a tap means "this side". */
  halves: Record<Side, Box>;
  /** Where each side stands. */
  shots: Record<Side, Box>;
  names: Record<Side, Box>;
  nameSize: number;
  /** Shown under them on the page, or only on the poster. */
  named: boolean;
  deck: Box;
  columns: number;
  tile: { w: number; h: number };
  gap: number;
  inset: number;
  vs: Box;
  bar: Box;
}

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Under a face there is a name, on one line. */
export const TILE_NAME = 24;

export function buildLayout(input: BuildLayoutInput): BuildLayout {
  return isWide(input.width, input.height) ? wideLayout(input) : tallLayout(input);
}

function tallLayout(input: BuildLayoutInput): BuildLayout {
  const { width, height, top, bottom, size, turn, full, keyboard } = input;
  const tablet = width >= 700;
  const small = !tablet && height < 640;
  const margin = tablet ? 32 : 16;
  const base = height - Math.max(bottom, 12);

  const sizes = box((width - (tablet ? 360 : 280)) / 2, top + 2, tablet ? 360 : 280, 40);
  const tool = box(margin - 11, top, 44, 44);

  const titleSize = tablet ? 46 : small ? 23 : 30;
  const titleY = keyboard ? top : sizes.y + sizes.h + (small ? 0 : 4);
  const titleH = keyboard ? 0 : Math.ceil(titleSize * 1.36);
  const title = keyboard ? null : { ...box(margin, titleY, width - margin * 2, titleH), size: titleSize }; // prettier-ignore

  // The deck keeps two and a bit rows of faces on the smallest phone there is.
  const stageY = titleY + titleH + (keyboard ? 0 : 4);
  const stageH = keyboard
    ? clamp(height * 0.24, 72, 130)
    : clamp((height - top) * (tablet ? 0.32 : 0.31), 130, tablet ? 420 : 240);
  const floor = stageY + stageH;
  const deck = box(0, floor, width, height - floor);

  const gap = tablet ? 14 : 10;
  const columns = tablet ? 6 : 4;
  const tileW = (width - margin * 2 - gap * (columns - 1)) / columns;
  const tile = { w: tileW, h: tileW + TILE_NAME };

  // Whoever's turn it is stands a little nearer.
  const near = 0.55;
  const cut = width * (turn === 'a' ? near : 1 - near);
  const pad = tablet ? 20 : 8;

  const barH = tablet ? 62 : 56;
  const barW = Math.min(width - margin * 2, 420);
  const bar = box((width - barW) / 2, base - barH, barW, barH);

  if (!full) {
    return {
      wide: false,
      tool,
      sizes,
      title,
      halves: {
        a: box(0, stageY, cut, stageH),
        b: box(cut, stageY, width - cut, stageH),
      },
      shots: {
        a: box(pad, stageY, cut - pad * 1.5, stageH),
        b: box(cut + pad * 0.5, stageY, width - cut - pad * 1.5, stageH),
      },
      names: { a: box(0, floor, cut, 0), b: box(cut, floor, width - cut, 0) },
      nameSize: 23,
      named: false,
      deck,
      columns,
      tile,
      gap,
      inset: margin,
      vs: box(width / 2, floor, 0, 0),
      bar,
    };
  }

  const away = { ...deck, y: height + 40 };
  const from = sizes.y + sizes.h;
  const to = bar.y - (small ? 6 : 14);
  if (size === 1) {
    // Nose to nose, with the names under them and the VS where the shoulders part.
    const nameSize = tablet ? 46 : small ? 23 : 30;
    const nameH = Math.ceil(nameSize * 1.4);
    const room = to - from - nameH - 4;
    const h = Math.min(room, (width * 0.56) / 0.62);
    const y = from + (room - h) / 2;
    const w = width * 0.56;
    const vsW = tablet ? 180 : small ? 84 : 108;
    const nameY = y + h + 4;
    return {
      wide: false,
      tool,
      sizes,
      title: null,
      halves: {
        a: box(0, from, width / 2, to - from),
        b: box(width / 2, from, width / 2, to - from),
      },
      shots: { a: box(-width * 0.04, y, w, h), b: box(width * 0.48, y, w, h) },
      names: {
        a: box(margin, nameY, width / 2 - margin - 6, nameH),
        b: box(width / 2 + 6, nameY, width / 2 - margin - 6, nameH),
      },
      nameSize,
      named: true,
      deck: away,
      columns,
      tile,
      gap,
      inset: margin,
      vs: box((width - vsW) / 2, nameY - vsW / VS_SHAPE - (small ? 4 : 10), vsW, vsW / VS_SHAPE),
      bar,
    };
  }
  // Two teams, one above the other. The VS sits on the seam, in front of the
  // upper team's shoulders and never over a face in the lower one.
  const nameSize = tablet ? 38 : small ? 18 : 23;
  const nameH = Math.ceil(nameSize * 1.4);
  const seam = tablet ? 56 : small ? 26 : 40;
  const across = Math.min(width - margin * 2, tablet ? 640 : 460);
  const h = Math.min((to - from - nameH * 2 - seam) / 2, across * 0.72);
  const y = from + (to - from - nameH * 2 - seam - h * 2) / 2;
  const x = (width - across) / 2;
  const upper = y + nameH;
  const lower = upper + h + seam;
  const middle = upper + h + seam / 2;
  const vsW = tablet ? 170 : small ? 84 : 112;
  const vsH = vsW / VS_SHAPE;
  return {
    wide: false,
    tool,
    sizes,
    title: null,
    halves: { a: box(0, from, width, middle - from), b: box(0, middle, width, to - middle) },
    shots: { a: box(x, upper, across, h), b: box(x, lower, across, h) },
    names: { a: box(x, y, across, nameH), b: box(x, lower + h, across, nameH) },
    nameSize,
    named: true,
    deck: away,
    columns,
    tile,
    gap,
    inset: margin,
    vs: box((width - vsW) / 2, lower + 4 - vsH, vsW, vsH),
    bar,
  };
}

function wideLayout(input: BuildLayoutInput): BuildLayout {
  const { width, height, top, bottom, size, turn, full } = input;
  const small = height < 760;
  const cx = width / 2;
  const edge = clamp(width * 0.022, 20, 56);
  const base = height - Math.max(bottom, small ? 16 : 26);

  const titleSize = small ? 38 : 46;
  const deckW = clamp(width * 0.4, 400, 660);
  const title = { ...box(cx - deckW / 2 - 60, top + (small ? 0 : 8), deckW + 120, Math.ceil(titleSize * 1.36)), size: titleSize }; // prettier-ignore
  const sizes = box(cx - 180, title.y + title.h + 4, 360, 40);
  const tool = box(19, top, 44, 44);
  const deckY = sizes.y + sizes.h + (small ? 10 : 18);
  const deck = box(cx - deckW / 2, deckY, deckW, height - deckY);
  const gap = 14;
  const columns = deckW >= 600 ? 6 : deckW >= 480 ? 5 : 4;
  const inset = 12;
  const tileW = (deckW - inset * 2 - gap * (columns - 1)) / columns;
  const tile = { w: tileW, h: tileW + TILE_NAME };

  const barH = 62;
  const nameSize = small ? 30 : 38;
  const nameH = Math.ceil(nameSize * 1.4);

  if (!full) {
    const zone = cx - deckW / 2 - edge * 2;
    const floor = base - nameH;
    // The side whose turn it is comes forward. The other waits a step back.
    const box2 = (side: Side): Box => {
      const h = Math.min(floor - top - 12, zone * 1.62) * (turn === side ? 1 : 0.9);
      const w = zone * (turn === side ? 1 : 0.9);
      const x = side === 'a' ? edge + (zone - w) / 2 : width - edge - zone + (zone - w) / 2;
      return box(x, floor - h, w, h);
    };
    const bar = box(cx - 210, base - barH, 420, barH);
    return {
      wide: true,
      tool,
      sizes,
      title,
      halves: {
        a: box(0, top, cx - deckW / 2, height - top),
        b: box(cx + deckW / 2, top, cx - deckW / 2, height - top),
      },
      shots: { a: box2('a'), b: box2('b') },
      names: {
        a: box(edge, floor, zone, nameH),
        b: box(width - edge - zone, floor, zone, nameH),
      },
      nameSize,
      named: true,
      deck,
      columns,
      tile,
      gap,
      inset,
      vs: box(cx, base, 0, 0),
      bar,
    };
  }

  const bar = box(cx - 210, base - barH, 420, barH);
  const topOf = sizes.y + sizes.h;
  const vsW = clamp(width * 0.14, small ? 130 : 170, 230);
  const vsH = vsW / VS_SHAPE;
  const vs = box(cx - vsW / 2, bar.y - (small ? 10 : 22) - vsH, vsW, vsH);
  const away = { ...deck, y: height + 60 };
  if (size === 1) {
    const floor = base - nameH;
    // Under the switch: two big heads would otherwise lean in over it.
    const h = floor - top - (small ? 44 : 62);
    const w = Math.min(width * 0.36, h * 0.74);
    const apart = vsW * 0.2;
    const a = box(cx - apart - w, floor - h, w, h);
    const b = box(cx + apart, floor - h, w, h);
    return {
      wide: true,
      tool,
      sizes: { ...sizes, y: top + (small ? 0 : 10) },
      title: null,
      halves: { a: box(0, top, cx, height - top), b: box(cx, top, cx, height - top) },
      shots: { a, b },
      names: {
        a: box(a.x, floor, w * 0.86, nameH),
        b: box(b.x + w * 0.14, floor, w * 0.86, nameH),
      },
      nameSize,
      named: true,
      deck: away,
      columns,
      tile,
      gap,
      inset,
      vs,
      bar,
    };
  }
  // Whoever stands nearest the middle is looking straight into it, so the VS gets
  // a gap of its own rather than their faces.
  const inner = vsW * 0.46;
  const room = cx - edge - inner;
  const shotTop = topOf - 40;
  const h = Math.min(base - nameH - shotTop, room / 1.36);
  const y = shotTop + (base - nameH - shotTop - h) / 2;
  return {
    wide: true,
    tool,
    sizes: { ...sizes, y: top + (small ? 0 : 10) },
    title: null,
    halves: { a: box(0, top, cx, height - top), b: box(cx, top, cx, height - top) },
    shots: { a: box(edge, y, room, h), b: box(cx + inner, y, room, h) },
    // Under the middle of their team, and never as far as the VS.
    names: {
      a: box(edge + vsW * 0.1, y + h, room - vsW * 0.2, nameH),
      b: box(cx + inner + vsW * 0.1, y + h, room - vsW * 0.2, nameH),
    },
    nameSize,
    named: true,
    deck: away,
    columns,
    tile,
    gap,
    inset,
    vs,
    bar,
  };
}

/** How far up the back row stands, and how tall a narrow figure may be, both in
 *  heights of an ordinary one. */
const LIFT = 0.5;
const TALLEST = 1.12;

/** Who is behind, and who in front, by place in the team. The captain is 0. */
const ROWS: Record<number, [back: number[], front: number[]]> = {
  3: [[1, 2], [0]],
  4: [[2, 3], [1, 0]], // prettier-ignore
  5: [[3, 2, 4], [1, 0]], // prettier-ignore
};

/**
 * Everybody on one side, standing in `shot` with their feet on its bottom edge.
 *
 * One on their own fills it. A team in a wide box is a line (the battle's own
 * group shot). In a tall box a line would be five small heads and a lot of
 * nothing, so they stand as for a team photo: a back row, looking over the
 * shoulders of a front one.
 */
export function stand(shot: Box, ratios: number[], mirror: boolean): Placed[] {
  if (ratios.length === 0) return [];
  if (ratios.length === 1) {
    const h = Math.min(shot.h, shot.w / ratios[0]);
    const w = h * ratios[0];
    return [{ x: shot.x + (shot.w - w) / 2, y: shot.y + shot.h - h, w, h, z: 5 }];
  }
  const rows = ROWS[ratios.length];
  if (!rows || shot.h / shot.w < 0.95) return groupShot(shot, ratios, mirror);

  const [back, front] = rows;
  const most = Math.max(back.length, front.length);
  /** How much of each one shows past the next in the row. */
  const clear = 0.66;
  const typical = 0.68;
  /** The front row is nearer, so it is a little larger. */
  const nearer = front.length === 1 ? 1.22 : 1.1;
  const w = Math.min(
    shot.w / (1 + clear * (most - 1)) / (front.length === most ? nearer : 1),
    // Two rows: the front one whole, and the heads of the back one over it.
    (shot.h / (LIFT + TALLEST)) * typical,
  );
  const placed: Placed[] = [];
  const row = (who: number[], size: number, lift: number, z: number) => {
    const span = size * (1 + clear * (who.length - 1));
    const x0 = shot.x + (shot.w - span) / 2;
    who.forEach((id, i) => {
      const h = Math.min(size / ratios[id], (size / typical) * TALLEST);
      const wide = h * ratios[id];
      const left = x0 + i * size * clear + (size - wide) / 2;
      placed[id] = {
        x: mirror ? 2 * shot.x + shot.w - left - wide : left,
        y: shot.y + shot.h - lift - h,
        w: wide,
        h,
        // Facing right, whoever is further left is nearer, so no face is covered.
        z: z + who.length - i,
      };
    });
  };
  const tall = w / typical;
  row(back, w, tall * LIFT, 0);
  row(front, w * nearer, 0, 5);
  return placed;
}
