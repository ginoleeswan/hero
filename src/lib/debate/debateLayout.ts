// Where everything on the debate stage goes, as numbers, so the balance is
// something a test can check (the packet and the battle do the same).
//
// One picture, shared: the two paintings meet along a slanted edge in the middle
// of it, and the same edge carries on down through a bar with a name on each side.
// The six tests wait in a row under that. Each comes up to the middle to be fought
// over, and is then pinned along the top of the bar on the side of whoever won it,
// clear of both faces. The row they leave is where the buttons come.
import type { Box } from '../game/packetLayout';
import { FLAME_LINE, fitNames, flameWidth } from '../game/fit';
import { cutShowing, leanOf, seamShift, vsBox } from './painting';

export interface DebateLayoutInput {
  /** Who they are, once that is known: some of them need a narrower picture. */
  ids?: readonly [string, string];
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
  /** Each with a line above it: whose pick it is. */
  names: [Box, Box];
  labelH: number;
  /** Straight on under the paintings, and as wide. */
  bar: Box;
  /** Where the edge between them crosses the middle of the bar, from its left. */
  seam: number;
  /** A test while it is being fought over. */
  duel: Box;
  /** Either side of the edge once the VS is gone: what each scored, then the result. */
  scores: [Box, Box];
  scoreSize: number;
  /** How far above the panel the two heads come out over the top of it. */
  pop: number;
  nameSize: number;
  nameLines: [number, number];
  /** The VS, on the centre line, between the names. */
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
/** The most the edge moves for being ahead, before anybody has won: a share of the width. */
export const PUSH = 0.05;
/** How far the VS hangs below the bar. */
const VS_DROP = 8;

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A framed picture's width for its height, at its widest and at its narrowest. */
const [WIDEST, NARROWEST] = [1.6, 1.02];
/**
 * As wide as it can be with nobody's cut-off hair showing. Most of the portraits were
 * painted to the edge of the picture behind the head, so that has to be past the frame.
 */
function widthFor(
  { ids }: DebateLayoutInput,
  h: number,
  most: number,
  crest: number,
  pop: number,
  barH: number,
) {
  let w = Math.min(most, h * WIDEST);
  if (!ids) return w;
  const bare = (at: number) => cutShowing(ids, at, h, vsBox(at, crest, h + barH + VS_DROP), pop);
  while (w > h * NARROWEST && bare(w) > 1) w -= h * 0.03;
  return w;
}

/** `n` cells in one row, centred on `cx`. */
const line = (n: number, cx: number, y: number, w: number, h: number): Box[] =>
  Array.from({ length: n }, (_, i) => box(cx + (i - n / 2) * w, y, w, h));

/** What a side has won, along the top of the bar from the outside in. Given for the left. */
const pins = (n: number, edge: number, y: number, size: number): Box[] =>
  Array.from({ length: n }, (_, i) => box(edge + i * size, y, size, size));

export function debateLayout(input: DebateLayoutInput): DebateLayout {
  return input.width >= WIDE_FROM ? wideLayout(input) : tallLayout(input);
}

function place(
  { width, tests, wins, names: called }: DebateLayoutInput,
  panel: Box,
  /** Of the bar, and how far in from its ends the names start. */
  { h: barH, inset, size, labelH }: { h: number; inset: number; size: number; labelH: number },
  cell: { w: number; h: number; art: number },
  /** How wide the VS is. It hangs a little below the bar. */
  crest: number,
) {
  const cx = width / 2;
  const bar = box(panel.x, panel.y + panel.h, panel.w, barH);
  const seat = vsBox(panel.w, crest, panel.h + barH + VS_DROP);
  const lean = leanOf(panel.w, panel.h);
  const seam = panel.w / 2 + seamShift(panel.w, panel.h, seat) - lean * (0.5 + barH / panel.h / 2);
  const beside = 4 + (lean * barH) / panel.h / 2;
  const scoreSize = Math.round(size * 1.1);
  const scoreW = flameWidth('100') * scoreSize;
  // One either side of the VS, and then of the scores, wherever they are pushed to.
  const scored = scoreW + panel.w * PUSH + beside + Math.abs(seam - panel.w / 2);
  const nameW = panel.w / 2 - inset - 8 - Math.max(crest / 2, scored);
  // Two lines of a name still have to go in the bar.
  const stacked = Math.min(size * STACKED, (barH - labelH - 10) / (2 * FLAME_LINE));
  const { size: nameSize, lines: nameLines } = fitNames(called, nameW, size, stacked);
  const [tallA, tallB] = nameLines.map((n) => labelH + Math.ceil(n * nameSize * FLAME_LINE));
  const names: [Box, Box] = [
    box(bar.x + inset, bar.y + (barH - tallA) / 2, nameW, tallA),
    box(bar.x + bar.w - inset - nameW, bar.y + (barH - tallB) / 2, nameW, tallB),
  ];
  // All six of them fit on the winner's side of the bar.
  const pin = Math.min(cell.art * 0.92, (panel.w * 0.56 - inset) / 6);
  const pinY = bar.y - pin * 0.86;
  const pinned = (n: number) => pins(n, bar.x + inset - 4, pinY, pin);
  const art = crest * 0.68;
  const duel = box(cx - art / 2, bar.y - art * 0.96, art, art);
  return {
    names,
    labelH,
    nameSize,
    nameLines,
    bar,
    seam,
    duel,
    scores: [
      box(bar.x + seam - beside - scoreW, bar.y, scoreW, barH),
      box(bar.x + seam + beside, bar.y, scoreW, barH),
    ] as [Box, Box],
    scoreSize,
    won: [pinned(wins[0]), pinned(wins[1]).map((b) => ({ ...b, x: width - b.x - b.w }))] as [
      Box[],
      Box[],
    ],
    vs: { ...seat, x: panel.x + seat.x, y: panel.y + seat.y },
    row: (y: number, w: number) => line(tests, cx, y, w, cell.h),
  };
}

function wideLayout(input: DebateLayoutInput): DebateLayout {
  const { width, height, top } = input;
  const room = clamp(height - 40, 600, 900);
  const small = room < 800;
  const cell = small ? { w: 82, h: 66, art: 44 } : { w: 96, h: 90, art: 64 };
  const words = 720;
  const title = box((width - words) / 2, top + (small ? 4 : 14), words, small ? 56 : 62);
  const line = box(title.x, title.y + title.h, words, 26);
  const pop = small ? 34 : 50;
  const y = line.y + line.h + pop + 2;
  const barH = small ? 66 : 88;
  const gap = VS_DROP + (small ? 6 : 10);
  const under = barH + gap + cell.h + (small ? 14 : 22);
  const most = Math.min(width - 64, 1160);
  // Any wider for its height and the paintings are cropped to a strip of face.
  const h = Math.min(room - under - y, most / WIDEST);
  const crest = clamp(h * 0.35, 96, 170);
  const w = widthFor(input, h, most, crest, pop, barH);
  const panel = { ...box((width - w) / 2, y, w, h), radius: 24 };
  const bar = { h: barH, inset: 26, size: small ? 28 : 36, labelH: small ? 17 : 20 };
  const { row, ...placed } = place(input, panel, bar, cell, crest);
  const band = panel.y + panel.h + barH + gap;
  return {
    wide: true,
    height: Math.round(panel.y + panel.h + under),
    titleSize: small ? 45 : 50,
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
  const barH = tablet ? 88 : 68;
  const gap = VS_DROP + (tablet ? 14 : 6);
  const under = barH + gap + cell.h + 14;
  // Right to the edges of a phone. A tablet has margins to spare.
  const most = width - (tablet ? 56 : 0);
  // Show the top of the next thing on the page, but never at the paintings' expense.
  const h = clamp(height - 32 - y - under, 230, most * 1.14);
  const crest = tablet ? 190 : clamp(h * 0.3, 92, width * 0.33);
  const w = tablet ? widthFor(input, h, most, crest, pop, barH) : width;
  const panel = { ...box((width - w) / 2, y, w, h), radius: tablet ? 24 : 0 };
  const { row, ...placed } = place(
    input,
    panel,
    tablet
      ? { h: barH, inset: 26, size: 36, labelH: 20 }
      : { h: barH, inset: 16, size: 24, labelH: 16 },
    cell,
    crest,
  );
  const band = panel.y + panel.h + barH + gap;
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
