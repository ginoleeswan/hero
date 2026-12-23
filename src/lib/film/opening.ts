// The first screen of a film: its name, its poster, and everybody in it facing each other
// across the poster in the light that comes off it. On a phone they are over the top of it,
// nose to nose. Where everything goes is worked out here, so that it can be checked for every
// screen and every film without drawing one.
import { frontOf, stand, type Standing } from '../debate/stand';
import type { Box } from '../game/packetLayout';
import { FLAME_LINE } from '../game/fit';
import { tallestOf, type Face, type Sides } from './people';
import { nameOf } from './words';

export interface StandingFace extends Face {
  spot: Standing;
  side: 'left' | 'right';
  /** Outwards from the poster. */
  place: number;
  /** Nobody is standing behind them, and the back of them is not off the screen. */
  open: boolean;
  /** The face, for a finger. */
  touch: Box;
  /** The top of their name, and the middle of it: under the chin, not on it. */
  tag: { x: number; y: number };
}

export interface OpeningLayout {
  wide: boolean;
  height: number;
  title: Box & { size: number; step: number; lines: string[] };
  /** What it says under the name. */
  line: Box & { rows: number };
  facts: Box;
  poster: Box | null;
  /** As big as the poster is with nobody there, which is how it starts. */
  alone: Box | null;
  faces: StandingFace[];
  light: { x: number; y: number; r: number };
  buttons: Box;
}

/** What this is out of, before it is known how many of them there is room for. */
export const MOST_A_SIDE = 4;

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
/** From one nose to the next, in heads, with the outer one in front of the back of the inner. */
const STEP = { wide: 1.2, tall: 0.8 };
/** A head from the nose to the very back of it, with some hair. */
const BACK = 1.7;
const LINE = { wide: 26, tall: 22 };
/** What is under it starts on the first screen, so that nobody thinks this is all there is. */
const PEEK = { wide: 84, tall: 58 };
const POSTER = 2 / 3;
/** The beige under it comes up over the end of it by this much: it is PAPER_SHEET_RADIUS. */
const LIP = 24;

/** Near enough: it is only for whether it goes on one line or two. */
const rowsOf = (words: string | null, width: number, wide: boolean): number =>
  words ? Math.min(3, Math.max(1, Math.ceil((words.length * (wide ? 9.4 : 8)) / width))) : 0;

const within = (sides: Sides, n: number): Sides => [sides[0].slice(0, n), sides[1].slice(0, n)];

/** `middle` is where the nearest noses are measured from, and `gap` how far off they are. */
function facing(
  sides: Sides,
  at: { width: number; middle: number; y: number; head: number; gap: number; step: number },
): StandingFace[] {
  const { width, middle, y, head, gap, step } = at;
  return sides.flatMap((camp, i) =>
    camp.flatMap((who, place): StandingFace[] => {
      const side = i === 0 ? 'left' : 'right';
      const out = side === 'left' ? -1 : 1;
      // A visor or a beak goes out in front of the nose, and would be on the poster.
      const nose = gap + (place === 0 ? frontOf(who.id) * head : 0) + place * step * head;
      const x = middle + out * nose;
      const spot = stand(who.id, { x, y, size: head, looks: side === 'left' ? 'right' : 'left' });
      if (!spot) return [];
      const off = side === 'left' ? spot.x <= 1 : spot.x + spot.w >= width - 1;
      const reach = (place === camp.length - 1 ? 1.3 : step) * head;
      return [
        {
          ...who,
          spot,
          side,
          place,
          open: spot.cut && !off && place === camp.length - 1,
          touch: box(out < 0 ? x - reach : x, y - head * 0.8, reach, head * 1.75),
          tag: { x: x + out * reach * 0.46, y: y + head * 1.32 },
        },
      ];
    }),
  );
}

export function openingLayout({
  width,
  height: screen,
  top,
  title: words,
  line: said,
  facts: hasFacts,
  poster: hasPoster,
  sides: everybody,
}: {
  width: number;
  height: number;
  /** Taken by the bar. */
  top: number;
  title: string;
  line: string | null;
  facts: boolean;
  poster: boolean;
  sides: Sides;
}): OpeningLayout {
  const wide = width >= 900 && width > screen;
  const short = screen < 700;
  const margin = width >= 700 ? 48 : 20;
  const across = Math.min(width - margin * 2, 1240);

  const name = nameOf(words, across, wide ? Math.min(88, screen * 0.1) : width >= 700 ? 64 : 46);
  const step = Math.ceil(name.size * (name.lines.length > 1 ? 1.08 : FLAME_LINE));
  const title = {
    ...box(
      (width - across) / 2,
      top + (short ? 2 : wide ? 10 : 14),
      across,
      // The last line of it needs room for what hangs under it.
      step * name.lines.length + (name.lines.length > 1 ? name.size * 0.14 : 0),
    ),
    ...name,
    step,
  };
  const reading = Math.min(across - 16, wide ? 860 : 560);
  const rows = rowsOf(said, reading, wide);
  const line = {
    ...box(
      (width - reading) / 2,
      title.y + title.h + (rows ? 6 : 0),
      reading,
      rows * LINE[wide ? 'wide' : 'tall'],
    ),
    rows,
  };
  const facts = box(margin, line.y + line.h + 6, width - margin * 2, hasFacts ? 20 : 0);
  const from = facts.y + facts.h + (short ? 8 : 14);

  const under = 52 + (short ? 18 : 26) + LIP;
  const count = everybody[0].length + everybody[1].length;
  const single = count === 1;
  const up = tallestOf(within(everybody, wide ? MOST_A_SIDE : 2));
  // Everybody has to be somebody you can recognise, and the poster has to be a poster, even
  // if that is a little more than one screen.
  const least = wide
    ? 300
    : count === 0
      ? hasPoster
        ? 300
        : 120
      : single
        ? width * 0.62
        : width * 0.2 * (up + 1.2) + (hasPoster ? 168 : 40);
  const nothing = count === 0 && !hasPoster;
  const height = nothing
    ? from + 120 + under
    : Math.max(screen - PEEK[wide ? 'wide' : 'tall'], Math.ceil(from + least + 12 + under));
  const buttons = box(margin, height - under, width - margin * 2, 52);
  const bottom = buttons.y - (short ? 10 : 16);
  const room = bottom - from;
  const x = width / 2;

  const big = Math.min(room - 12, wide ? 540 : 430, ((width - margin * 2) * 0.86) / POSTER);
  const alone = hasPoster
    ? box(x - (big * POSTER) / 2, from + (room - big) / 2, big * POSTER, big)
    : null;

  let poster = alone;
  let faces: StandingFace[] = [];
  let light = { x, y: from + room / 2, r: wide ? Math.min(screen * 0.85, width * 0.5) : width * 0.85 }; // prettier-ignore

  if (single && alone) {
    // One of them, looking at it.
    const h = wide ? big : Math.min(room - 12, (width * 0.44) / POSTER);
    const w = h * POSTER;
    const head = wide ? h * 0.38 : Math.min(width * 0.29, h * 0.42);
    const gap = head * (wide ? 0.34 : 0.2);
    // The two of them together are what is in the middle.
    const all = w + gap + head * (wide ? 1.75 : 1.5);
    const left = wide ? x - all / 2 : margin;
    poster = box(left, from + (room - h) / 2, w, h);
    const nose = { width, middle: left + w, y: poster.y + h * 0.44, head, gap, step: 1 };
    faces = facing(everybody, nose);
    light = { ...light, y: poster.y + h / 2 };
  } else if (single) {
    const head = Math.min(room * 0.3, width * 0.3);
    const y = from + room * 0.44;
    faces = facing(everybody, { width, middle: x, y, head, gap: -head * 0.72, step: 1 });
    light = { x, y: y + head * 0.2, r: Math.min(width * 0.85, head * 3.4) };
  } else if (count > 1 && wide) {
    const head = alone ? big * 0.37 : Math.min(room * 0.3, 190);
    const gap = alone ? alone.w / 2 + head * 0.2 : head * 0.42;
    const y = alone ? alone.y + alone.h * 0.45 : from + room * 0.47;
    const reach = x - gap;
    // As few as get to the edge of the screen, or everybody there is.
    const fits = Math.max(1, Math.ceil((reach - head * BACK) / (head * STEP.wide)) + 1);
    const n = Math.min(MOST_A_SIDE, everybody[0].length, fits);
    faces = facing(within(everybody, n), { width, middle: x, y, head, gap, step: STEP.wide });
    light = { x, y: y + head * 0.3, r: Math.max(light.r * 0.8, gap + head * (1.9 + (n - 1) * STEP.wide)) }; // prettier-ignore
  } else if (count > 1) {
    const most = width * (width >= 700 ? 0.17 : 0.255);
    const head = Math.min(most, alone ? (room - 168) / (up + 1.2) : room * 0.3);
    const n = Math.min(everybody[0].length, width >= 700 ? 3 : 2);
    const y = alone ? from + head * up : from + room * 0.44;
    faces = facing(within(everybody, n), {
      width,
      middle: x,
      y,
      head,
      gap: head * 0.17,
      step: STEP.tall,
    });
    light = { ...light, y: y + head * 0.5 };
    if (alone) {
      // Under their chins.
      const t = y + head * 1.2;
      const h = Math.min(bottom - t, width >= 700 ? width * 0.56 : 300);
      poster = box(x - (h * POSTER) / 2, t, h * POSTER, h);
    }
  }

  return { wide, height, title, line, facts, poster, alone, faces, light, buttons };
}
