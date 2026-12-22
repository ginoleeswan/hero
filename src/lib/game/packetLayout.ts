// Where everything on the packet screen goes, as arithmetic rather than flexbox.
//
// Two layers draw this screen: the 3D scene (the packet, and the stickers after
// they come off it) and the React Native text and controls over it. They have to
// agree to the pixel, and the composition has to balance at every size: the
// packet on the centre line, equal margins either side, a clue column on each
// side of it. Computing it once gives both layers the same numbers and makes the
// balance something a test can check.

import type { ClueKind } from './packets';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The packet in scene units, which is what the stickers on it are placed in. */
const PACKET = { w: 1.13, h: 1.62 };
/** Width over height of the packet. */
export const PACKET_ASPECT = PACKET.w / PACKET.h;
/** The longest side of a sticker drawn in 3D, in pixels: a clue, and the character. */
export const CLUE_TEXTURE = 720;
export const PRIZE_TEXTURE = 1400;

/**
 * Where the five sit on the foil, from its centre: two above the mask, three
 * below, like a five on a die. `dir` is the corner each one peels from.
 */
export const STICKER_SPOTS: Record<
  ClueKind,
  { x: number; y: number; rot: number; dir: [number, number] }
> = {
  era: { x: -0.275, y: 0.385, rot: 0.1, dir: [-1, 1] },
  home: { x: 0.275, y: 0.38, rot: -0.09, dir: [1, 1] },
  origin: { x: -0.3, y: -0.235, rot: 0.07, dir: [-1, -0.3] },
  weakness: { x: 0.3, y: -0.24, rot: -0.08, dir: [1, -0.3] },
  signature: { x: 0, y: -0.435, rot: -0.04, dir: [0.35, -1] },
};
/** The longest side of a sticker on the packet, in the same units. */
export const STICKER_SIZE = 0.39;

/** The square on the page a sticker covers while it is still on the packet. */
export function spotBox(packet: Box, kind: ClueKind): Box {
  const px = packet.h / PACKET.h;
  const { x, y } = STICKER_SPOTS[kind];
  const size = STICKER_SIZE * px;
  return {
    x: packet.x + packet.w / 2 + x * px - size / 2,
    y: packet.y + packet.h / 2 - y * px - size / 2,
    w: size,
    h: size,
  };
}

/** The painting inside the packet, and how wide a hole each lost sticker leaves. */
const PAINTING = { w: 1, h: 1.32 };
const HOLE = 0.3;

/** The hole where a sticker was, and the painting placed so the right part shows in it. */
export function holeBox(packet: Box, kind: ClueKind): { hole: Box; painting: Box } {
  const px = packet.h / PACKET.h;
  const { x, y } = STICKER_SPOTS[kind];
  const size = HOLE * px;
  const w = PAINTING.w * px;
  const h = PAINTING.h * px;
  return {
    hole: box(
      packet.x + packet.w / 2 + x * px - size / 2,
      packet.y + packet.h / 2 - y * px - size / 2,
      size,
      size,
    ),
    painting: box(size / 2 - x * px - w / 2, size / 2 + y * px - h / 2, w, h),
  };
}
const SLOTS = 5;

export interface Slot {
  /** The sticker itself. */
  sticker: Box;
  /** The sentence beside it. Null on a phone, where the headline carries it. */
  text: (Box & { align: 'left' | 'right' }) | null;
}

export interface PacketLayout {
  wide: boolean;
  /** Streak, packet number, album. */
  tools: Box;
  packet: Box;
  /** The big line: the question, then each clue as it comes. Phones only. */
  headline: Box & { size: number; clueSize: number };
  /** "Three stickers left", or on a phone the row of peeled stickers. */
  status: Box;
  field: Box;
  /** The two halves of the question either side of the packet. Wide only. */
  words: { left: Box; right: Box; size: number } | null;
  /** One per sticker gone, in the order they went. */
  slots: Slot[];
  clueSize: number;
  /** The ending. */
  end: {
    name: Box;
    nameSize: number;
    prize: Box;
    card: Box;
    chart: boolean;
    align: 'left' | 'center';
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

/** The packet, as large as fits in `room`, centred in it. */
function fitPacket(room: Box): Box {
  const h = Math.min(room.h, room.w / PACKET_ASPECT);
  const w = h * PACKET_ASPECT;
  return box(room.x + (room.w - w) / 2, room.y + (room.h - h) / 2, w, h);
}

export interface LayoutInput {
  width: number;
  height: number;
  /** What is already taken at the top: the site header, or the notch. */
  top: number;
  /** The home indicator. */
  bottom: number;
  /** Stickers gone so far. */
  gone: number;
  /** The keyboard is up and the player is naming someone. */
  typing?: boolean;
  /** There are enough results to draw how everyone did. */
  chart?: boolean;
}

export const isWide = (width: number, height: number): boolean => width >= 860 && width > height;

export function packetLayout(input: LayoutInput): PacketLayout {
  return isWide(input.width, input.height) ? wideLayout(input) : tallLayout(input);
}

/** Icon buttons whose glyphs line up with the site header's logo and profile icon. */
function toolRow(width: number, y: number): Box {
  const edge = width < 768 ? 16 : 28;
  return box(edge - 9, y, width - edge * 2 + 9, 44);
}

function tallLayout({
  width,
  height,
  top,
  bottom,
  gone,
  typing,
  chart: wanted = true,
}: LayoutInput): PacketLayout {
  const tablet = width >= 700;
  const small = !tablet && height < 700;
  const margin = tablet ? 32 : 20;
  const column = Math.min(width - margin * 2, tablet ? 560 : 440);
  const left = (width - column) / 2;
  const base = height - Math.max(bottom, small ? 12 : 20);

  const fieldH = tablet ? 66 : small ? 50 : 58;
  const rowH = tablet ? 84 : small ? 42 : 50;
  const headH = tablet ? 104 : small ? 56 : 72;
  const gap = tablet ? 16 : small ? 6 : 10;

  const field = box(left, base - fieldH, column, fieldH);
  const status = box(left, field.y - gap - rowH, column, rowH);
  const headline = box(left, status.y - gap - headH, column, headH);
  const tools = toolRow(width, top);

  // With the keyboard up there is no room for the words, so the packet takes it.
  const stageTop = typing ? top + 8 : tools.y + tools.h + 4;
  const stageEnd = typing ? field.y - 12 : headline.y - (small ? 8 : 14);
  const packet = fitPacket(
    box(margin, stageTop, width - margin * 2, Math.max(80, stageEnd - stageTop)),
  );

  // Five stickers have to share the row with "Give up", so the last one closes them up.
  const last = gone >= SLOTS;
  const size = last ? Math.min(rowH, small ? 40 : tablet ? 84 : 46) : rowH;
  const space = last ? 5 : tablet ? 14 : 9;
  const giveUp = last ? 76 : 0;
  const rowW = gone * size + Math.max(0, gone - 1) * space + giveUp;
  const slots = Array.from({ length: gone }, (_, i): Slot => ({
    sticker: box((width - rowW) / 2 + i * (size + space), status.y + (rowH - size) / 2, size, size),
    text: null,
  }));

  const chart = wanted && height - top >= 640;
  const nameH = tablet ? 134 : small ? 80 : 104;
  const cardH = (tablet ? 300 : small ? 164 : 188) + (chart ? 104 : 0);
  const name = box(margin, top + (small ? 2 : 10), width - margin * 2, nameH);
  const card = box(left, base - cardH, column, cardH);
  return {
    wide: false,
    tools,
    packet,
    headline: {
      ...headline,
      size: tablet ? 64 : small ? 34 : 44,
      clueSize: tablet ? 40 : small ? 23 : 28,
    },
    status,
    field,
    words: null,
    slots,
    clueSize: 0,
    end: {
      name,
      nameSize: tablet ? 92 : small ? 56 : 72,
      prize: box(margin, name.y + nameH, width - margin * 2, card.y - name.y - nameH - 8),
      card,
      chart,
      align: 'center',
    },
  };
}

function wideLayout({
  width,
  height,
  top,
  bottom,
  gone,
  chart: wanted = true,
}: LayoutInput): PacketLayout {
  const margin = clamp(width * 0.04, 28, 72);
  const base = height - Math.max(bottom, clamp(height * 0.046, 24, 52));
  const column = 460;
  const left = (width - column) / 2;
  const field = box(left, base - 58, column, 58);
  const status = box(left, field.y - 12 - 26, column, 26);
  const stageTop = top + clamp(height * 0.022, 10, 26);
  const stageEnd = status.y - clamp(height * 0.026, 14, 30);
  const packet = fitPacket(box(margin, stageTop, width - margin * 2, stageEnd - stageTop));
  const side = packet.x;
  const middle = packet.y + packet.h / 2;

  const sticker = clamp(width * 0.1, 92, 168);
  const inner = clamp(width * 0.026, 20, 48);
  const between = clamp(width * 0.014, 14, 24);
  const clueSize = clamp(width * 0.022, 22, 38);
  const textW = Math.min(side - inner - sticker - between - margin * 0.5, clueSize * 7.8);
  const pitch = sticker + clamp(height * 0.044, 18, 52);
  const slots = Array.from({ length: gone }, (_, i): Slot => {
    const onLeft = i % 2 === 0;
    const mates = onLeft ? Math.ceil(gone / 2) : Math.floor(gone / 2);
    const cy = middle + (Math.floor(i / 2) - (mates - 1) / 2) * pitch;
    const x = onLeft ? packet.x - inner - sticker : packet.x + packet.w + inner;
    return {
      sticker: box(x, cy - sticker / 2, sticker, sticker),
      text: {
        ...box(
          onLeft ? x - between - textW : x + sticker + between,
          cy - sticker / 2,
          textW,
          sticker,
        ),
        align: onLeft ? 'right' : 'left',
      },
    };
  });

  const wordSize = clamp(width * 0.096, 72, 196);
  const wordBox = (x: number) => box(x, middle - wordSize * 0.7, side, wordSize * 1.4);
  const prizeX = width * 0.5;
  const cardW = Math.min(width * 0.36, 520);
  const cardX = width * 0.08;
  const nameSize = clamp(width * 0.085, 72, 140);
  const chart = wanted && height - top >= 600;
  const cardH = chart ? 308 : 196;
  const nameH = nameSize * 1.24 + 26;
  const blockH = nameH + 20 + cardH;
  const blockTop = top + (base - top - blockH) / 2;
  return {
    wide: true,
    tools: toolRow(width, top + 6),
    packet,
    headline: { ...status, size: 0, clueSize: 0 },
    status,
    field,
    words: { left: wordBox(0), right: wordBox(packet.x + packet.w), size: wordSize },
    slots,
    clueSize,
    end: {
      name: box(cardX, blockTop, width * 0.42, nameH),
      nameSize,
      prize: box(prizeX, top + 16, width - prizeX - margin, base - top - 16),
      card: box(cardX, blockTop + nameH + 20, cardW, cardH),
      chart,
      align: 'left',
    },
  };
}
