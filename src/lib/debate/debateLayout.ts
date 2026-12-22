// Where everything on the debate stage goes, as numbers, so the balance is
// something a test can check (the packet and the battle do the same).
//
// One picture, shared: the two paintings meet along a slanted edge in the middle
// of it, and the same edge carries on down through a bar with a name on each side.
// Everything else takes turns in one place: a test comes up to the middle while it is
// being fought over, and under the bar there is a dot for each round, and then the
// buttons in their place.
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
  /** How many rounds there will be. */
  tests: number;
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
  /** Either side of the edge once the VS is gone: what each scored. */
  scores: [Box, Box];
  scoreSize: number;
  /** Room over their heads, inside the picture. */
  air: number;
  /** How far above the panel the two heads come out over the top of it. */
  pop: number;
  nameSize: number;
  nameLines: [number, number];
  /** The VS, on the centre line, between the names. */
  vs: Box;
  /** A dot for each round, while they are being fought. */
  dots: Box[];
  /** The buttons, once there are any, where the dots were. */
  foot: Box;
}

const WIDE_FROM = 900;
/** How much smaller a name is set when it takes two lines. */
const STACKED = 0.82;
/** The most the edge moves for being ahead, before anybody has won: a share of the width. */
export const PUSH = 0.05;
/** Of a picture that fades out along the top: how much of it is over their heads. */
const AIR = 0.2;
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

const DOT = 8;
const DOT_STEP = 20;
/** `n` dots in one row, about the middle of this. */
const dotsIn = (n: number, { x, y, w, h }: Box): Box[] =>
  Array.from({ length: n }, (_, i) =>
    box(x + w / 2 + (i - (n - 1) / 2) * DOT_STEP - DOT / 2, y + (h - DOT) / 2, DOT, DOT),
  );

export function debateLayout(input: DebateLayoutInput): DebateLayout {
  return input.width >= WIDE_FROM ? wideLayout(input) : tallLayout(input);
}

function place(
  { width, names: called }: DebateLayoutInput,
  panel: Box,
  /** Of the bar, and how far in from its ends the names start. */
  { h: barH, inset, size, labelH }: { h: number; inset: number; size: number; labelH: number },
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
  // Under both chins.
  const art = crest * 0.7;
  const duel = box(cx - art / 2, bar.y - art * 0.9, art, art);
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
    vs: { ...seat, x: panel.x + seat.x, y: panel.y + seat.y },
  };
}

function wideLayout(input: DebateLayoutInput): DebateLayout {
  const { width, height, top } = input;
  const room = clamp(height - 40, 600, 900);
  const small = room < 800;
  const words = 720;
  const title = box((width - words) / 2, top + (small ? 4 : 14), words, small ? 56 : 62);
  const line = box(title.x, title.y + title.h, words, 26);
  const pop = small ? 34 : 50;
  const y = line.y + line.h + pop + 2;
  const barH = small ? 66 : 88;
  const gap = VS_DROP + (small ? 8 : 14);
  const under = barH + gap + 52 + (small ? 18 : 28);
  const most = Math.min(width - 64, 1160);
  // Any wider for its height and the paintings are cropped to a strip of face.
  const h = Math.min(room - under - y, most / WIDEST);
  const crest = clamp(h * 0.35, 96, 170);
  const w = widthFor(input, h, most, crest, pop, barH);
  const panel = { ...box((width - w) / 2, y, w, h), radius: 24 };
  const bar = { h: barH, inset: 26, size: small ? 28 : 36, labelH: small ? 17 : 20 };
  const foot = box((width - 360) / 2, panel.y + panel.h + barH + gap, 360, 52);
  return {
    wide: true,
    height: Math.round(panel.y + panel.h + under),
    titleSize: small ? 45 : 50,
    title,
    line,
    panel,
    ...place(input, panel, bar, crest),
    air: 0,
    pop,
    dots: dotsIn(input.tests, foot),
    foot,
  };
}

function tallLayout(input: DebateLayoutInput): DebateLayout {
  const { width, height, top } = input;
  const tablet = width >= 600;
  const margin = tablet ? 40 : 14;
  const title = box(margin, top + (tablet ? 24 : 8), width - margin * 2, tablet ? 62 : 48);
  const line = box(margin, title.y + title.h, width - margin * 2, tablet ? 28 : 24);
  const footH = tablet ? 56 : 48;
  const pop = tablet ? 54 : 0;
  const y = line.y + line.h + (pop || 12);
  const barH = tablet ? 88 : 68;
  const gap = VS_DROP + (tablet ? 14 : 8);
  const under = barH + gap + footH + 18;
  // Right to the edges of a phone. A tablet has margins to spare.
  const most = width - (tablet ? 56 : 0);
  // Show the top of the next thing on the page, but never at the paintings' expense.
  const h = clamp(height - 32 - y - under, 230, most * 1.14);
  const crest = tablet ? 190 : clamp(h * 0.3, 92, width * 0.33);
  const w = tablet ? widthFor(input, h, most, crest, pop, barH) : width;
  const panel = { ...box((width - w) / 2, y, w, h), radius: tablet ? 24 : 0 };
  const placed = place(
    input,
    panel,
    tablet
      ? { h: barH, inset: 26, size: 36, labelH: 20 }
      : { h: barH, inset: 16, size: 24, labelH: 16 },
    crest,
  );
  const foot = box(margin, panel.y + panel.h + barH + gap, width - margin * 2, footH);
  return {
    wide: false,
    height: Math.round(panel.y + panel.h + under),
    titleSize: tablet ? 50 : 38,
    title,
    line,
    panel,
    ...placed,
    air: tablet ? 0 : Math.round(h * AIR),
    pop,
    dots: dotsIn(input.tests, foot),
    foot,
  };
}
