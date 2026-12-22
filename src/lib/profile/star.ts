// Whoever is on the cover of your profile: who that is, who else it could be, and
// where they stand. They are laid out as a magazine does it, with your name across
// the top and the top of their head in front of it.
import { COLORS } from '../../constants/colors';
import cutouts from '../debate/cutouts.json';
import faces from '../debate/faces.json';
import { TRIM } from '../debate/painting';
import { SQUADS, PLAIN_TINT } from '../clash/clash';
import type { Box } from '../game/packetLayout';
import { figureOf } from '../game/figures';
import { FLAME_LINE, fitLine, fitTwoLines, flameWidth } from '../game/fit';

export interface Star {
  id: string;
  name: string;
  portrait_url?: string | null;
  image_url?: string | null;
}

/** Who somebody new is offered: everybody knows them, and no two paintings are alike. */
const FAMOUS = ['69', '638', '620', '720', '370', '490', '332', '423', '644', '589', '226', '275'];
const KNOWN = new Map(SQUADS.flatMap((s) => s.fighters).map((f) => [f.id, f]));
export const FAMOUS_STARS: Star[] = FAMOUS.flatMap((id) => {
  const f = KNOWN.get(id);
  return f ? [{ id, name: f.name, portrait_url: f.art }] : [];
});

/** Fewer than this along the bottom is a gap, not a line-up. */
const BENCH = { least: 8, most: 16 };

/**
 * Who is waiting along the bottom. The ones you have saved, then enough famous ones to
 * make a line-up of it. Whoever is on the cover is always in it, and never moves: the
 * line-up is the same whoever is picked from it.
 */
export function benchOf(saved: Star[], star: Star | null): Star[] {
  const seen = new Set<string>();
  const fresh = (s: Star) => !seen.has(s.id) && !!seen.add(s.id);
  const mine = saved.filter(fresh).slice(0, BENCH.most);
  const line = [
    ...mine,
    ...FAMOUS_STARS.filter(fresh).slice(0, Math.max(0, BENCH.least - mine.length)),
  ];
  return star && !line.some((s) => s.id === star.id) ? [star, ...line] : line;
}

type Face = [nose: number, eyes: number, size: number, shape: number, ground: string, x?: number, y?: number]; // prettier-ignore
type Cutout = [left: number, top: number, width: number, height: number];
const FACES = faces as unknown as Record<string, Face | undefined>;
const CUTOUTS = cutouts as unknown as Record<string, Cutout | undefined>;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** What their painting is painted on, which is what is all round it on the cover. */
export const groundOf = (id: string | undefined): string =>
  (id && (FACES[id]?.[4] ?? figureOf(id)?.tint)) || PLAIN_TINT;

/** The same in shadow. Yellow with black in it is olive, so it goes to amber instead. */
export function deepOf(ground: string): string {
  const [r, g, b] = rgb(ground);
  const yellow = r > b * 1.6 && g > b * 1.6 && r > g * 0.85;
  const by = yellow ? [0.52, 0.32, 0.2] : [0.36, 0.36, 0.42];
  return `#${[r, g, b].map((v, i) => Math.round(v * by[i]).toString(16).padStart(2, '0')).join('')}`; // prettier-ignore
}

/** Paper on most of them. On yellow and the like that cannot be read, so it is ink. */
export function wordsOn(ground: string): string {
  const [r, g, b] = rgb(ground).map((v) => (v / 255 <= 0.04 ? v / 3294 : ((v / 255 + 0.055) / 1.055) ** 2.4)); // prettier-ignore
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.27 ? COLORS.deepNavy : COLORS.beige;
}

/** How much of your name is behind the top of their head. */
const BEHIND = 0.24;
/** Of a line of Flame: where the tops of its capitals are, and its baseline. */
const CAPS = 0.2;
const BASE = 0.84;
/** How far below that a g goes. */
const TAIL = 0.24;
/** Between two lines of a name, for its size: close, as it is on a cover. */
const LEADING = 0.9;
/**
 * Every painting is of a head and shoulders, and every chin in one is above here. So all
 * of them are shown from the top of the hair to this, and nobody loses any of their face.
 */
const COLLAR = 0.87;
/** The top of a head nobody has cut out. */
const CROWN = 0.05;
/**
 * From the middle of the screen to the end of a nose, for the height of what is shown.
 * It puts the middle of what you see of them under the middle of the name. Measured on
 * all of the cut-outs: that is 0.31 to 0.36 for half of them, and 0.3 for the famous.
 */
const NOSE = 0.31;

export interface TitleSpot {
  size: number;
  lines: string[];
  /** The box each line is in, and how far each is below the one before. */
  lineHeight: number;
  step: number;
  /** The top of the first box, and where the last line stands. */
  y: number;
  base: number;
  /** The lowest any of it goes: the end of a tail, if the last line has one. */
  foot: number;
}

/** In two, wherever leaves the shorter long line. */
function halves(words: string): string[] {
  const list = words.trim().split(/\s+/);
  const cuts = list.slice(1).map((_, i) => [list.slice(0, i + 1), list.slice(i + 1)].map((l) => l.join(' '))); // prettier-ignore
  const longest = (pair: string[]) => Math.max(...pair.map(flameWidth));
  return cuts.reduce((a, b) => (longest(b) < longest(a) ? b : a), cuts[0]);
}

/**
 * Your name, as large as it goes. It is on two lines if that makes it `worth` that many
 * times as large.
 */
export function titleSpot(
  words: string,
  { width, top, largest, worth }: { width: number; top: number; largest: number; worth: number },
): TitleSpot {
  const one = fitLine(words, width, largest);
  const two = fitTwoLines(words, width, largest * 0.72);
  const split = two > one * worth && /\S\s+\S/.test(words);
  const size = Math.max(30, Math.floor(split ? two : one));
  const lines = split ? halves(words) : [words];
  const lineHeight = Math.ceil(size * FLAME_LINE);
  const step = Math.round(size * LEADING);
  const y = Math.round(top - size * CAPS);
  const base = y + step * (lines.length - 1) + lineHeight * BASE;
  const foot = base + (/[gjpqyQJ,;]/.test(lines[lines.length - 1]) ? size * TAIL : 0);
  return { size, lines, lineHeight, step, y, base, foot };
}

/**
 * Letters that are another letter, or none, without their lower part: a y is a v, an E
 * is an F. Those go in front of the head, and the rest behind it.
 */
const NEEDS_ITS_FOOT = /[gjpqyuELQJU,;_]/;

/** A line cut wherever it changes from behind the head to in front of it. */
export function woven(line: string): { text: string; front: boolean }[] {
  const parts: { text: string; front: boolean }[] = [];
  for (const letter of line) {
    const front = NEEDS_ITS_FOOT.test(letter);
    const last = parts.at(-1);
    if (last?.front === front) last.text += letter;
    else parts.push({ text: letter, front });
  }
  return parts;
}

export interface StarSpot {
  /** The whole painting, some of it off the edges. */
  painting: Box;
  /** The figure alone, exactly on top of itself. Null for somebody not cut out. */
  figure: Box | null;
  mirror: boolean;
  /** Where the picture can stop: under every chin. */
  foot: number;
}

/** Where the top of somebody's head comes to, up in the title. */
export const crownAt = (title: TitleSpot) => title.base - title.size * BEHIND;

/** A sliver off each side, so that a painted edge is never on the screen. */
const SLIVER = 0.01;

/**
 * Where they stand. Seven in eight were painted running off the left, and the back of
 * their head is not in the painting at all. So that side is always at the edge of the
 * screen, or past it, where nobody expects to see more.
 *
 * With `fill` the painting is as wide as the screen as well, and they are as near to
 * the middle as that leaves room for. Without it they stand against the left.
 */
export function starSpot(
  id: string,
  { width, crown: top, tall, fill }: { width: number; crown: number; tall: number; fill: boolean },
): StarSpot {
  const face = FACES[id];
  const [at, , , shape] = (face ?? [620, 340, 280, 700]).slice(0, 4).map((v) => Number(v) / 1000);
  const mirror = at < 0;
  const nose = mirror ? 1 + at : at;
  const cut = figureOf(id) && face ? CUTOUTS[id]?.map((v) => v / 1000) : undefined;
  if (cut && mirror) cut[0] = 1 - cut[0] - cut[2];
  const crown = cut ? cut[1] : CROWN;
  const off = Math.max(SLIVER, (face?.[5] ?? 0) / 1000);
  const least = fill ? width / (1 - off * 2) / shape : 0;
  const h = Math.max(tall / (COLLAR - crown), least);
  const w = shape * h;
  const y = top - crown * h;
  const middle = width / 2 + NOSE * (COLLAR - crown) * h - nose * w;
  const x = fill ? Math.min(-off * w, Math.max(width - w * (1 - off), middle)) : -off * w;
  return {
    painting: { x, y, w, h },
    figure: cut ? { x: x + cut[0] * w, y: y + cut[1] * h, w: cut[2] * w, h: cut[3] * h } : null,
    mirror,
    foot: y + (COLLAR - 0.02) * h,
  };
}

/**
 * Where a painting goes in a panel this size for its painted border, if it has one, to
 * be outside it. The top of it is what shows.
 */
export function panelArt(id: string, width: number) {
  const face = FACES[id];
  const x = (face?.[5] ?? 0) / 1000 || TRIM.x;
  const y = (face?.[6] ?? 0) / 1000 || TRIM.y;
  const across = Math.round(width / (1 - x * 2));
  const shape = face ? face[3] / 1000 : 0.75;
  return {
    left: Math.round((width - across) / 2),
    top: -Math.ceil((across / shape) * y),
    width: across,
  };
}
