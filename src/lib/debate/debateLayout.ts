// Where everything on the debate stage goes, as numbers, so the balance is
// something a test can check (the packet and the battle do the same).
//
// The two stand nose to nose about the centre line. The six tests wait in a row
// under them, and when a side is picked each one goes over to whoever wins it:
// out beside them on a wide screen, underneath on a phone.
import type { Box } from '../game/packetLayout';

export interface DebateLayoutInput {
  width: number;
  /** The window's, not the stage's. */
  height: number;
  /** Already taken at the top: the site header, or the notch. */
  top: number;
  /** Width over height of each sticker. */
  shapes: [number, number];
  /** Tests on show, and how many each side takes. */
  tests: number;
  wins: [number, number];
}

export interface DebateLayout {
  wide: boolean;
  /** The whole stage. The page carries on below it. */
  height: number;
  titleSize: number;
  title: Box;
  line: Box;
  shots: [Box, Box];
  names: [Box, Box];
  nameSize: number;
  /** The sticker and its label, at full size. Every cell is one of these. */
  cell: { w: number; h: number; art: number };
  /** Before a side is picked. */
  row: Box[];
  /** Afterwards, by side and then in the order they were won. */
  won: [Box[], Box[]];
  /** The button, once there is one. */
  foot: Box;
}

const WIDE_FROM = 900;
/** Most stickers are about this shape. The stage's height must not wait for theirs. */
const SHAPE = 0.72;

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** `n` cells in rows of `across`, centred on `cx`, the last row centred too. */
function grid(n: number, across: number, cx: number, y: number, w: number, h: number): Box[] {
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / across);
    const inRow = Math.min(across, n - row * across);
    return box(cx + ((i % across) - inRow / 2) * w, y + row * h, w, h);
  });
}

export function debateLayout(input: DebateLayoutInput): DebateLayout {
  return input.width >= WIDE_FROM ? wideLayout(input) : tallLayout(input);
}

/** The pair, equally far from the centre line, standing on `floor`. */
function pair(
  width: number,
  floor: number,
  h: number,
  gap: number,
  most: number,
  shapes: [number, number],
): [Box, Box] {
  const size = (ar: number) => {
    const w = Math.min(most, h * ar);
    return { w, h: w / ar };
  };
  const [a, b] = [size(shapes[0]), size(shapes[1])];
  const cx = width / 2;
  return [box(cx - gap / 2 - a.w, floor - a.h, a.w, a.h), box(cx + gap / 2, floor - b.h, b.w, b.h)];
}

function wideLayout({ width, height, top, shapes, tests, wins }: DebateLayoutInput): DebateLayout {
  const room = clamp(height - 72, 600, 880);
  // A laptop has room for three rows of these only if they are smaller.
  const cell = room < 720 ? { w: 84, h: 72, art: 46 } : { w: 96, h: 92, art: 64 };
  const words = 660;
  const title = box((width - words) / 2, top + 14, words, 62);
  const line = box(title.x, title.y + title.h, words, 26);
  const ceiling = line.y + line.h + 20;
  // Room outside each of them for two columns of what they win.
  const side = 36 + cell.w * 2 + 24;
  const gap = 24;
  const most = Math.min((width - side * 2 - gap) / 2, 480);
  const nameH = 46;
  const under = 10 + nameH + 16 + cell.h + 30;
  // On a tall window they run out of width first, and the stage stops with them.
  const full = Math.min(room, Math.round(ceiling + most / SHAPE + under));
  const band = box(0, full - 30 - cell.h, width, cell.h);
  const nameY = band.y - 16 - nameH;
  const floor = nameY - 10;
  const h = floor - ceiling;
  const shots = pair(width, floor, h, gap, most, shapes);
  // Centred under each of them, and no wider than reaches the centre line.
  const names = shots.map((s) => {
    const cx = s.x + s.w / 2;
    const w = Math.min(width / 2 - side, Math.abs(width / 2 - cx) * 2 - 12);
    return box(cx - w / 2, nameY, w, nameH);
  }) as [Box, Box];
  const won = wins.map((n, i) => {
    const s = shots[i];
    const cx = i === 0 ? s.x - 36 - cell.w : s.x + s.w + 36 + cell.w;
    const across = n > 3 ? 2 : 1;
    const deep = Math.ceil(n / across) * (cell.h + 10);
    const mid = (ceiling + floor) / 2;
    return grid(n, across, cx, mid - deep / 2 + 5, cell.w, cell.h + 10).map((c) => ({
      ...c,
      h: cell.h,
    }));
  }) as [Box[], Box[]];
  return {
    wide: true,
    height: full,
    titleSize: 50,
    title,
    line,
    shots,
    names,
    nameSize: 38,
    cell,
    row: grid(tests, tests, width / 2, band.y, cell.w + 8, cell.h),
    won,
    foot: box((width - 360) / 2, band.y + (band.h - 52) / 2, 360, 52),
  };
}

function tallLayout({ width, height, top, shapes, tests, wins }: DebateLayoutInput): DebateLayout {
  const tablet = width >= 600;
  const margin = tablet ? 40 : 14;
  const titleSize = tablet ? 50 : 38;
  const title = box(margin, top + (tablet ? 24 : 8), width - margin * 2, tablet ? 62 : 48);
  const line = box(margin, title.y + title.h, width - margin * 2, tablet ? 28 : 24);
  const gap = tablet ? 20 : 10;
  const nameH = tablet ? 48 : 34;
  const cellW = Math.min((width / 2 - margin - gap / 2) / 3, tablet ? 100 : 64);
  const cell = tablet ? { w: cellW, h: 96, art: 68 } : { w: cellW, h: 62, art: 42 };
  const footH = tablet ? 56 : 48;
  const ceiling = line.y + line.h + (tablet ? 24 : 14);
  const under = nameH + 12 + cell.h * 2 + 8 + footH + 20;
  const most = (width - margin * 2 - gap) / 2;
  // Show the top of the next thing on the page, but never at the stickers' expense.
  const h = Math.min(most / SHAPE, Math.max(170, height - 36 - ceiling - under));
  const floor = ceiling + h;
  const shots = pair(width, floor, h, gap, most, shapes);
  const nameY = floor + 6;
  const names = shots.map((_, i) =>
    box(i === 0 ? margin : width / 2 + gap / 2, nameY, most, nameH),
  ) as [Box, Box];
  const zone = nameY + nameH + 6;
  const foot = box(margin, zone + cell.h * 2 + 8, width - margin * 2, footH);
  const won = wins.map((n, i) => grid(n, 3, names[i].x + names[i].w / 2, zone, cell.w, cell.h)) as [
    Box[],
    Box[],
  ];
  return {
    wide: false,
    height: foot.y + footH + 20,
    titleSize,
    title,
    line,
    shots,
    names,
    nameSize: tablet ? 38 : 23,
    cell,
    row: grid(tests, tests, width / 2, zone + (foot.y + footH - zone - cell.h) / 2, cell.w, cell.h),
    won,
    foot,
  };
}
