// Where everything on the debate stage goes, as numbers, so the balance is
// something a test can check (the packet and the battle do the same).
//
// Two people face to face with nothing round them: heads the same size, eyes on one line,
// both noses the same way back from the middle, and the VS in the space between, at the
// height of their eyes, where faces go in and it covers nobody. That is where the light
// comes from too. A name is under each head. All of it is measured in heads, so it holds
// together on any screen, and everything else takes turns in one place: a test comes up
// where the VS was, and there is a dot for each round where the buttons will be.
import type { Box } from '../game/packetLayout';
import { FLAME_LINE, fitNames, flameWidth } from '../game/fit';
import { VS_SHAPE, boltOf } from './painting';

export interface DebateLayoutInput {
  names: readonly [string, string];
  /** How far up the taller of them goes above the eyes, in heads (crownOf). */
  crown?: number;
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
  /** How big a head is, in points, and how far down everybody's eyes are. */
  head: number;
  eyes: number;
  /** How far across each nose is. */
  noses: [number, number];
  /** Where it comes from, and how far it goes. */
  light: { x: number; y: number; rx: number; ry: number };
  /** There is nothing left of either of them this far down. */
  floor: number;
  /** Each with a line under it: whose pick it is. */
  names: [Box, Box];
  labelH: number;
  nameSize: number;
  nameLines: [number, number];
  /** How far whoever wins comes in to the middle, and how far their name can with them. */
  win: { by: number; names: [number, number] };
  /** Between them. */
  vs: Box;
  /** A test while it is being fought over, and what each of them scored in it. */
  duel: Box;
  scores: [Box, Box];
  scoreSize: number;
  /** A dot for each round, while they are being fought. */
  dots: Box[];
  /** The buttons, once there are any, where the dots were. */
  foot: Box;
}

const WIDE_FROM = 600;
/** How much smaller a name is set when it takes two lines. */
const STACKED = 0.72;

/** In heads, for a screen with room at the sides and for one without. */
const WIDE = {
  gap: 0.67,
  vs: 1.18,
  name: 1.3,
  tag: 0.3,
  reach: [3.7, 2.35],
  hair: 1.75,
  win: 0.92,
};
const TALL = {
  gap: 0.49,
  vs: 0.98,
  name: 1.34,
  tag: 0.27,
  reach: [3.4, 2.15],
  hair: 1.6,
  win: 0.5,
};
/** From the eyes to where the shortest of them have run out. */
const BUST = 1.72;
/** The most the line between them moves for being ahead, before anybody has won. */
export const PUSH = 0.4;

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const DOT = 8;
const DOT_STEP = 20;
/** `n` dots in one row, about the middle of this. */
const dotsIn = (n: number, { x, y, w, h }: Box): Box[] =>
  Array.from({ length: n }, (_, i) =>
    box(x + w / 2 + (i - (n - 1) / 2) * DOT_STEP - DOT / 2, y + (h - DOT) / 2, DOT, DOT),
  );

export function debateLayout({
  names: called,
  crown = 0,
  width,
  height,
  top,
  tests,
}: DebateLayoutInput): DebateLayout {
  const wide = width >= WIDE_FROM;
  const k = wide ? WIDE : TALL;
  const cx = width / 2;
  const margin = wide ? 40 : 14;
  const title = box(margin, top + (wide ? 14 : 8), width - margin * 2, wide ? 62 : 48);
  const line = box(margin, title.y + title.h, title.w, wide ? 28 : 24);
  const [labelH, footH, gap, under] = wide ? [20, 52, 18, 28] : [16, 48, 12, 18];

  // Whatever is left once the words and the buttons have theirs, as long as there is room
  // across for two faces. Beside the title there is nothing for most people to run into.
  const above = wide ? title.y : line.y + line.h;
  const rest = height - 40 - above - labelH - gap - footH - under;
  const most = Math.round(
    clamp(rest / (k.hair + k.name + k.tag * FLAME_LINE), 84, width * (wide ? 0.215 : 0.31)),
  );
  // Everything from here down is in the same place whoever it is. Somebody with hair that
  // would go up into the words has them both stand a little further back.
  const nameY = Math.round(above + most * (k.hair + k.name));
  const clear = line.y + line.h + 6;
  const head = Math.min(most, Math.floor((nameY - clear) / (k.name + crown)));
  const eyes = nameY - Math.round(head * k.name);
  const vsW = head * k.vs;
  const vs = box(cx - vsW / 2, eyes + head * 0.06 - vsW / VS_SHAPE / 2, vsW, vsW / VS_SHAPE);
  const art = head * (wide ? 0.95 : 0.82);
  const duel = box(cx - art / 2, eyes - art * 0.5, art, art);

  const nameW = wide ? Math.min(head * 2.5, width / 2 - margin - 12) : width / 2 - margin - 6;
  const { size: nameSize, lines: nameLines } = fitNames(
    called,
    nameW,
    Math.min(most * k.tag, 72),
    most * k.tag * STACKED,
  );
  // As tall as it would be for anybody, so that nothing under it moves with who it is.
  const nameH = labelH + Math.ceil(most * k.tag * FLAME_LINE * STACKED * 2);
  // Under the head, as long as there is room for all of it there.
  const across = wide ? Math.min(head * 1.62, width / 2 - margin - nameW / 2) : width / 4 + 2;
  const nameBox = (x: number, i: number) =>
    box(x - nameW / 2, nameY, nameW, labelH + Math.ceil(nameLines[i] * nameSize * FLAME_LINE));

  const nameBoxes: [Box, Box] = [nameBox(cx - across, 0), nameBox(cx + across, 1)];
  // Not into the other one's, which stays where it is.
  const half = (i: number) =>
    (nameLines[i] > 1 ? nameW : Math.min(nameW, flameWidth(called[i]) * nameSize)) / 2;
  const between = across * 2 - half(0) - half(1) - 20;
  const come = clamp(between, 0, head * k.win);

  // Under both chins, where there is the most room between them, on either side of the line.
  const scoreSize = Math.round(head * 0.34);
  const scoreW = Math.ceil(flameWidth('100') * scoreSize) + 2;
  const scoreH = Math.ceil(scoreSize * FLAME_LINE);
  const scoreY = eyes + head * 0.84;
  const { top: high, bottom: low } = boltOf(vs);
  const lineX =
    cx + ((low.x - high.x) / (low.y - high.y)) * (scoreY + scoreH / 2 - vs.y - vs.h / 2);
  const foot = box(margin, nameY + nameH + gap, width - margin * 2, footH);
  return {
    wide,
    height: Math.round(foot.y + footH + under),
    titleSize: wide ? 50 : 38,
    title,
    line,
    head,
    eyes,
    noses: [cx - head * k.gap, cx + head * k.gap],
    light: { x: cx, y: eyes + head * 0.06, rx: head * k.reach[0], ry: head * k.reach[1] },
    floor: eyes + head * BUST,
    names: nameBoxes,
    labelH,
    nameSize,
    nameLines,
    win: { by: head * k.win, names: [come, come] },
    vs,
    duel,
    scores: [
      box(lineX - head * 0.11 - scoreW, scoreY, scoreW, scoreH),
      box(lineX + head * 0.11, scoreY, scoreW, scoreH),
    ],
    scoreSize,
    dots: dotsIn(tests, foot),
    foot,
  };
}
