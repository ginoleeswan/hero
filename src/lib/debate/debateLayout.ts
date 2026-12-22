// Where everything on the debate stage goes, as numbers, so the balance is
// something a test can check (the packet and the battle do the same).
//
// One picture, shared: the two paintings meet along a slanted edge in the
// middle of it, names along the bottom. The six tests wait in a row underneath,
// and when a side is picked each one is stuck on the painting of whoever wins
// it, down the outside edge, behind their head. The row it leaves is where the
// button comes.
import type { Box } from '../game/packetLayout';
import { FLAME_LINE, fitNames } from '../game/fit';
import { vsBox } from './painting';

export interface DebateLayoutInput {
  names: readonly [string, string];
  width: number;
  /** The window's, not the stage's. */
  height: number;
  /** Already taken at the top: the site header, or the notch. */
  top: number;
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
  /** The two paintings. */
  panel: Box & { radius: number };
  names: [Box, Box];
  /** How far above the panel the two heads come out over the top of it. */
  pop: number;
  nameSize: number;
  nameLines: [number, number];
  /** The VS, on the centre line, clear of both faces and both names. */
  vs: Box;
  /** A test's sticker and its label. Every cell is one of these. */
  cell: { w: number; h: number; art: number };
  /** Before a side is picked. */
  row: Box[];
  /** Afterwards, by side and then in the order they were won. */
  won: [Box[], Box[]];
  /** The buttons, once there are any. */
  foot: Box;
}

const WIDE_FROM = 900;
/** How much smaller a name is set when it takes two lines. */
const STACKED = 0.82;

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** `n` cells in one row, centred on `cx`. */
const line = (n: number, cx: number, y: number, w: number, h: number): Box[] =>
  Array.from({ length: n }, (_, i) => box(cx + (i - n / 2) * w, y, w, h));

/**
 * What a side has won, standing on `floor` at the outside edge of the panel. A
 * second column only if one will not go in the height there is. Given for the
 * left; the right is its mirror image.
 */
function column(
  n: number,
  edge: number,
  room: number,
  floor: number,
  cell: { w: number; h: number },
): Box[] {
  const deep = Math.max(1, Math.floor(room / cell.h));
  const across = Math.ceil(n / deep);
  const rows = Math.ceil(n / across);
  return Array.from({ length: n }, (_, i) =>
    box(
      edge + (i % across) * cell.w,
      floor - (rows - Math.floor(i / across)) * cell.h,
      cell.w,
      cell.h,
    ),
  );
}

export function debateLayout(input: DebateLayoutInput): DebateLayout {
  return input.width >= WIDE_FROM ? wideLayout(input) : tallLayout(input);
}

function place(
  { width, tests, wins, names: called }: DebateLayoutInput,
  panel: Box,
  name: { inset: number; size: number; foot: number },
  cell: { w: number; h: number; art: number },
  /** How big the VS is, and how far below the paintings it hangs. */
  crest: { w: number; drop: number },
) {
  const cx = width / 2;
  // One either side of the VS.
  const nameW = panel.w / 2 - name.inset - crest.w / 2 - 10;
  const { size: nameSize, lines: nameLines } = fitNames(
    called,
    nameW,
    name.size,
    name.size * STACKED,
  );
  const [tallA, tallB] = nameLines.map((n) => Math.ceil(n * nameSize * FLAME_LINE));
  const nameFloor = panel.y + panel.h - name.foot;
  const names: [Box, Box] = [
    box(panel.x + name.inset, nameFloor - tallA, nameW, tallA),
    box(panel.x + panel.w - name.inset - nameW, nameFloor - tallB, nameW, tallB),
  ];
  // The sticker, not the space its label needs, lines up with the name.
  const edge = names[0].x - (cell.w - cell.art) / 2 + 2;
  const ceiling = panel.y + 12;
  // Level with each other, whichever name is the taller.
  const nameTop = Math.min(names[0].y, names[1].y) - 8;
  const stuck = (n: number) => column(n, edge, nameTop - ceiling, nameTop, cell);
  const won: [Box[], Box[]] = [
    stuck(wins[0]),
    stuck(wins[1]).map((b) => ({ ...b, x: width - b.x - b.w })),
  ];
  const seat = vsBox(panel.w, crest.w, panel.h + crest.drop);
  return {
    names,
    nameSize,
    nameLines,
    won,
    vs: { ...seat, x: panel.x + seat.x, y: panel.y + seat.y },
    row: (y: number, w: number) => line(tests, cx, y, w, cell.h),
  };
}

function wideLayout(input: DebateLayoutInput): DebateLayout {
  const { width, height, top } = input;
  const room = clamp(height - 40, 600, 900);
  const small = room < 760;
  const cell = small ? { w: 82, h: 70, art: 46 } : { w: 96, h: 90, art: 64 };
  const words = 720;
  const title = box((width - words) / 2, top + (small ? 8 : 14), words, 62);
  const line = box(title.x, title.y + title.h, words, 26);
  const pop = small ? 34 : 50;
  const y = line.y + line.h + pop + 2;
  // The VS hangs over the bottom edge, and what comes next makes room for it.
  const drop = small ? 16 : 24;
  const gap = drop + 8;
  const under = gap + cell.h + (small ? 14 : 22);
  const most = Math.min(width - 64, 1160);
  // Any wider for its height and the paintings are cropped to a strip of face.
  const h = Math.min(room - under - y, most / 1.7);
  const w = Math.min(most, h * 1.66);
  const panel = { ...box((width - w) / 2, y, w, h), radius: 24 };
  const { row, ...placed } = place(input, panel, { inset: 28, size: 40, foot: 20 }, cell, {
    w: clamp(h * 0.36, 104, 176),
    drop,
  });
  const band = panel.y + panel.h + gap;
  return {
    wide: true,
    height: Math.round(panel.y + panel.h + under),
    titleSize: 50,
    title,
    line,
    panel,
    ...placed,
    pop,
    cell,
    row: row(band, cell.w + 8),
    foot: box((width - 360) / 2, band + (cell.h - 52) / 2, 360, 52),
  };
}

function tallLayout(input: DebateLayoutInput): DebateLayout {
  const { width, height, top } = input;
  const tablet = width >= 600;
  const margin = tablet ? 40 : 14;
  const title = box(margin, top + (tablet ? 24 : 8), width - margin * 2, tablet ? 62 : 48);
  const line = box(margin, title.y + title.h, width - margin * 2, tablet ? 28 : 24);
  const cell = tablet
    ? { w: 96, h: 92, art: 66 }
    : { w: Math.min(62, (width - 12) / 6), h: 60, art: 40 };
  const footH = tablet ? 56 : 48;
  const pop = tablet ? 54 : 0;
  const y = line.y + line.h + (pop || 12);
  // The VS hangs over the bottom edge, and what comes next makes room for it.
  const drop = tablet ? 26 : 16;
  const gap = drop + 6;
  const under = gap + cell.h + 16;
  // Right to the edges of a phone. A tablet has margins to spare.
  const side = tablet ? 28 : 0;
  const w = width - side * 2;
  // Show the top of the next thing on the page, but never at the paintings' expense.
  const h = clamp(height - 32 - y - under, 230, w * 1.14);
  const panel = { ...box(side, y, w, h), radius: tablet ? 24 : 0 };
  const { row, ...placed } = place(
    input,
    panel,
    tablet ? { inset: 26, size: 38, foot: 20 } : { inset: 16, size: 25, foot: 14 },
    cell,
    { w: tablet ? 190 : clamp(h * 0.3, 92, width * 0.33), drop },
  );
  const band = panel.y + panel.h + gap;
  return {
    wide: false,
    height: Math.round(panel.y + panel.h + under),
    titleSize: tablet ? 50 : 38,
    title,
    line,
    panel,
    ...placed,
    pop,
    cell,
    row: row(band, cell.w),
    foot: box(margin, band + (cell.h - footH) / 2, width - margin * 2, footH),
  };
}
