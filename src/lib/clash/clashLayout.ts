// Where everything on the team battle screen goes, worked out once as numbers so
// the balance is something a test can check (the packet game does the same).
//
// Upright screens set the two fighters on a diagonal: theirs top right, yours
// bottom left, each one's name and number in the corner the other leaves free.
// Turn the page half way round and it is the same picture. Wide screens stand
// them side by side, mirrored about the centre line.
import { VS_SHAPE } from '../debate/painting';
import { isWide, type Box } from '../game/packetLayout';

export interface ClashLayoutInput {
  width: number;
  height: number;
  /** Already taken at the top: the site header, or the notch. */
  top: number;
  /** The home indicator. */
  bottom: number;
  /** Rounds in the battle. */
  rounds: number;
}

export interface Label extends Box {
  align: 'left' | 'right';
  /** Which end of the box the text sits at. */
  sit: 'top' | 'middle' | 'bottom';
}

export interface Placed extends Box {
  z: number;
}

export interface ClashLayout {
  wide: boolean;
  /** Sound, or back. */
  tool: Box;
  tests: Box[];
  word: Box & { size: number };
  mine: Box;
  theirs: Box;
  mineLabel: Label;
  theirsLabel: Label;
  nameSize: number;
  numberSize: number;
  hand: Box & { card: { w: number; h: number }; gap: number };
  /** Choosing a side. */
  pick: {
    title: Box & { size: number };
    /** The VS, between the two teams and over none of their faces. */
    vs: Box;
    /** Each half of the screen, for touch and for light. */
    halves: [Box, Box];
    shots: [Box, Box];
    names: [Box, Box];
    nameSize: number;
  };
  end: {
    shot: Box;
    title: Box & { size: number };
    card: Box;
    align: 'left' | 'center';
  };
}

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Figures are about this wide for their height. */
const SHAPE = 0.7;

export function clashLayout(input: ClashLayoutInput): ClashLayout {
  return isWide(input.width, input.height) ? wideLayout(input) : tallLayout(input);
}

function testRow(width: number, y: number, size: number, gap: number, rounds: number): Box[] {
  const total = rounds * size + (rounds - 1) * gap;
  return Array.from({ length: rounds }, (_, i) =>
    box((width - total) / 2 + i * (size + gap), y, size, size),
  );
}

function tallLayout({ width, height, top, bottom, rounds }: ClashLayoutInput): ClashLayout {
  const tablet = width >= 700;
  const small = !tablet && height < 700;
  const margin = tablet ? 40 : 16;
  const base = height - Math.max(bottom, small ? 10 : 18);

  const testSize = tablet ? 60 : small ? 36 : 44;
  const tests = testRow(width, top + (small ? 4 : 10), testSize, tablet ? 14 : 8, rounds);
  const wordH = tablet ? 92 : small ? 44 : 60;
  const word = {
    ...box(margin, tests[0].y + testSize + (small ? 0 : 4), width - margin * 2, wordH),
    size: tablet ? 68 : small ? 34 : 46,
  };

  const cardH = tablet ? 168 : small ? 82 : 108;
  // Two lines of a name, under each of them.
  const nameRow = tablet ? 40 : 32;
  const column = Math.min(width - margin * 2, 620);
  const gap = tablet ? 14 : 6;
  const hand = {
    ...box((width - column) / 2, base - cardH - nameRow, column, cardH + nameRow),
    card: { w: (column - gap * 4) / 5, h: cardH },
    gap,
  };

  const stage = box(0, word.y + word.h + (small ? 6 : 14), width, 0);
  stage.h = hand.y - (small ? 10 : 18) - stage.y;
  const fh = Math.min(stage.h * 0.66, (width * 0.62) / SHAPE);
  const fw = fh * SHAPE;
  // Centre the pair in whatever width there is, so a tablet does not pull them apart.
  const span = Math.min(width - margin * 1.5, fw * 1.72);
  const x0 = (width - span) / 2;
  const theirs = box(x0 + span - fw, stage.y, fw, fh);
  const mine = box(x0, stage.y + stage.h - fh, fw, fh);
  const side = span - fw - (tablet ? 20 : 10);
  const clear = stage.h - fh;

  // The VS, with the question under it.
  const vsW = tablet ? 168 : small ? 72 : 104;
  const vsH = vsW / VS_SHAPE;
  const titleH = tablet ? 72 : small ? 30 : 38;
  const bandH = vsH + titleH;
  const middle = top + (height - top) / 2;
  const band = middle - bandH / 2;
  const vs = box((width - vsW) / 2, band, vsW, vsH);
  const title = {
    ...box(margin, band + vsH, width - margin * 2, titleH),
    size: tablet ? 50 : small ? 23 : 28,
  };
  const pad = tablet ? 28 : small ? 6 : 14;
  const label = tablet ? 72 : small ? 38 : 50;
  const half = band - top;
  const shotH = half - pad - label;
  const shotW = Math.min(width - margin * 2, shotH * 1.75);
  const shotX = (width - shotW) / 2;
  const under = band + bandH;
  const names: [Box, Box] = [
    box(margin, top + pad, width - margin * 2, label),
    box(margin, height - pad - label, width - margin * 2, label),
  ];

  const endCard = tablet ? 420 : small ? 296 : 336;
  const endTitle = tablet ? 120 : small ? 62 : 84;
  const card = box((width - column) / 2, base - endCard, column, endCard);
  const headline = {
    ...box(margin, card.y - endTitle, width - margin * 2, endTitle),
    size: tablet ? 78 : small ? 40 : 54,
  };
  const shotTop = top + (small ? 6 : 16);
  const endW = Math.min(width - margin * 2, (headline.y - shotTop) * 1.62);
  const endH = endW / 1.62;
  // Whatever is left over goes above and below, so the page sits in the middle.
  const spare = (headline.y - shotTop - endH) / 2;
  headline.y -= spare;
  card.y -= spare;
  return {
    wide: false,
    tool: box(margin - 9, tests[0].y + testSize / 2 - 22, 44, 44),
    tests,
    word,
    mine,
    theirs,
    theirsLabel: { ...box(x0, stage.y, side, clear), align: 'left', sit: 'middle' },
    mineLabel: {
      ...box(x0 + span - side, stage.y + fh, side, clear),
      align: 'right',
      sit: 'middle',
    },
    nameSize: tablet ? 38 : small ? 19 : 25,
    // Room for "100", which is as wide as it gets.
    numberSize: Math.min(tablet ? 124 : small ? 56 : 80, side / 1.6),
    hand,
    pick: {
      title,
      vs,
      halves: [box(0, 0, width, middle), box(0, middle, width, height - middle)],
      shots: [box(shotX, names[0].y + label, shotW, shotH), box(shotX, under, shotW, shotH)],
      names,
      nameSize: tablet ? 54 : small ? 28 : 36,
    },
    end: {
      shot: box((width - endW) / 2, shotTop + spare, endW, endH),
      title: headline,
      card,
      align: 'center',
    },
  };
}

function wideLayout({ width, height, top, bottom, rounds }: ClashLayoutInput): ClashLayout {
  const small = height < 760;
  const cx = width / 2;
  const edge = clamp(width * 0.055, 48, 120);
  const base = height - Math.max(bottom, small ? 14 : 24);

  const testSize = small ? 44 : 54;
  const tests = testRow(width, top + (small ? 0 : 6), testSize, 12, rounds);
  const wordH = small ? 66 : 90;
  const word = {
    ...box(edge, tests[0].y + testSize, width - edge * 2, wordH),
    size: small ? 50 : 68,
  };

  const cardH = small ? 104 : clamp(height * 0.16, 130, 190);
  const nameRow = small ? 35 : 42;
  const gap = 16;
  const cardW = cardH * 0.86;
  const column = cardW * 5 + gap * 4;
  const hand = {
    ...box(cx - column / 2, base - cardH - nameRow, column, cardH + nameRow),
    card: { w: cardW, h: cardH },
    gap,
  };

  const stageY = word.y + wordH + (small ? 8 : 18);
  const fh = hand.y - (small ? 12 : 22) - stageY;
  const fw = fh * SHAPE;
  // Noses, not shoulders, should meet.
  const lap = fw * 0.02;
  const mine = box(cx - fw + lap, stageY, fw, fh);
  const theirs = box(cx - lap, stageY, fw, fh);
  const side = Math.min(360, mine.x - edge - 28);

  const titleH = small ? 84 : 132;
  const title = {
    ...box(edge, top + (small ? 0 : 12), width - edge * 2, titleH),
    size: small ? 54 : 80,
  };
  const label = small ? 60 : 84;
  const room = width / 2 - edge * 0.9;
  const shotH = Math.min(base - label - (title.y + titleH) - (small ? 8 : 20), room / 1.5);
  const shotY = title.y + titleH + (base - label - title.y - titleH - shotH) * 0.5;
  const shots: [Box, Box] = [
    box(width / 4 - room / 2 + edge * 0.15, shotY, room, shotH),
    box((width * 3) / 4 - room / 2 - edge * 0.15, shotY, room, shotH),
  ];

  // Below their faces, where the two line-ups come closest.
  const vsW = clamp(width * 0.12, small ? 104 : 130, 184);
  const vsH = vsW / VS_SHAPE;
  const vs = box(cx - vsW / 2, base - label / 2 - vsH * 0.72, vsW, vsH);

  const column2 = Math.min(560, width * 0.42);
  const inner = Math.min(width - edge * 2, 1320);
  const x0 = (width - inner) / 2;
  const cardEnd = small ? 350 : 414;
  const nameEnd = small ? 84 : 116;
  const block = nameEnd + cardEnd;
  const y0 = top + (base - top - block) / 2;
  const prizeW = inner - column2 - 40;
  const prizeH = Math.min(base - top - 20, prizeW / 1.35);
  return {
    wide: true,
    tool: box(edge < 60 ? 19 : 19, top, 44, 44),
    tests,
    word,
    mine,
    theirs,
    mineLabel: { ...box(mine.x - 28 - side, stageY, side, fh), align: 'right', sit: 'middle' },
    theirsLabel: {
      ...box(theirs.x + fw + 28, stageY, side, fh),
      align: 'left',
      sit: 'middle',
    },
    nameSize: small ? 32 : 44,
    numberSize: small ? 104 : 148,
    hand,
    pick: {
      title,
      vs,
      halves: [box(0, 0, width / 2, height), box(width / 2, 0, width / 2, height)],
      shots,
      names: [
        box(shots[0].x, shots[0].y + shotH, room, label),
        box(shots[1].x, shots[1].y + shotH, room, label),
      ],
      nameSize: small ? 40 : 56,
    },
    end: {
      shot: box(x0 + column2 + 40, top + (base - top - prizeH) / 2, prizeW, prizeH),
      title: { ...box(x0, y0, column2, nameEnd), size: small ? 58 : 82 },
      card: box(x0, y0 + nameEnd, column2, cardEnd),
      align: 'left',
    },
  };
}

/** Where the cards still in hand sit: centred, closing up as they are played. */
export function handSlots(hand: ClashLayout['hand'], count: number): Box[] {
  const { card, gap } = hand;
  const total = count * card.w + (count - 1) * gap;
  const x0 = hand.x + (hand.w - total) / 2;
  return Array.from({ length: count }, (_, i) =>
    box(x0 + i * (card.w + gap), hand.y, card.w, card.h),
  );
}

/** Who stands where, left to right, by place in the squad. The captain is 0. */
const LINE_UP: Record<number, number[]> = {
  1: [0],
  2: [0, 1],
  3: [1, 0, 2],
  4: [3, 1, 0, 2],
  5: [3, 1, 0, 2, 4],
};
/** How tall they are for the box, by how far they are from the captain. */
const RISE = [1, 0.86, 0.72];
/** How much of everybody but the first shows past whoever is in front of them. */
const CLEAR = { least: 0.56, most: 0.8 };

/**
 * Place up to five figures (given as width over height, captain first) in
 * `shot`, feet on its bottom edge.
 *
 * Everybody faces the same way, so each one stands behind the shoulder of the
 * one before and it is only ever the back of a head that is covered: every face
 * shows. The captain is the tallest and in the middle. They close up as the box
 * gets narrower, and once they are as close as they can be, they shrink.
 * Mirrored for the side that faces left.
 */
export function groupShot(shot: Box, ratios: number[], mirror: boolean): Placed[] {
  const order = LINE_UP[ratios.length] ?? ratios.map((_, i) => i);
  const captain = order.indexOf(0);
  // A wide captain in a narrow box sets the height for everybody, or they would
  // not be the tallest.
  const tall = Math.min(shot.h, (shot.w * 0.6) / ratios[0]);
  const sizes = order.map((who, i) => {
    const h = tall * RISE[Math.min(Math.abs(i - captain), RISE.length - 1)];
    const w = Math.min(h * ratios[who], shot.w * 0.6);
    return { w, h: w / ratios[who] };
  });
  const [first, ...rest] = sizes.map((z) => z.w);
  const others = rest.reduce((sum, w) => sum + w, 0);
  const fits = others > 0 ? (shot.w - first) / others : 1;
  const clear = clamp(fits, CLEAR.least, CLEAR.most);
  const span = first + others * clear;
  const k = Math.min(1, shot.w / span);
  const placed: Placed[] = [];
  let front = (shot.w - span * k) / 2;
  order.forEach((who, i) => {
    const w = sizes[i].w * k;
    const h = sizes[i].h * k;
    front += i === 0 ? w : w * clear;
    placed[who] = {
      x: shot.x + (mirror ? shot.w - front : front - w),
      y: shot.y + shot.h - h,
      w,
      h,
      z: order.length - i,
    };
  });
  return placed;
}
