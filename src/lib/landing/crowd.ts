// Who greets you on the landing page: two sides, nose to nose, with a light between them.
// Nearly every portrait was painted with the back of the head cut off in a straight line,
// so each of them stands behind the face of the next one out, and the last goes off the
// screen. Who can stand in front of whom, and how far apart, was measured on the pictures.
import { type Standing, stand } from '../debate/stand';
import { FLAME_LINE, fitLine } from '../game/fit';
import type { Box } from '../game/packetLayout';

export interface Somebody {
  id: string;
  name: string;
}
const list = (all: [string, string][]): Somebody[] => all.map(([id, name]) => ({ id, name }));

const MARIO: [string, string] = ['h_850dd0ee-0b63-44bd-8936-da706517d07a', 'Mario'];
const MALEFICENT: [string, string] = ['h_74c34420-461e-4f2c-8a0d-12e4a533e324', 'Maleficent'];
/** From the middle outwards, for two, three or four a side. Whoever is last covers most. */
const CAST: { left: Somebody[]; right: Somebody[] }[] = [
  {
    left: list([['620', 'Spider-Man'], ['720', 'Wonder Woman']]), // prettier-ignore
    right: list([['208', 'Darth Vader'], ['332', 'Hulk']]), // prettier-ignore
  },
  {
    left: list([['620', 'Spider-Man'], MARIO, ['720', 'Wonder Woman']]),
    right: list([
      ['208', 'Darth Vader'],
      ['332', 'Hulk'],
      ['309', 'Harley Quinn'],
    ]),
  },
  {
    left: list([['620', 'Spider-Man'], ['289', 'Goku'], MARIO, ['720', 'Wonder Woman']]),
    right: list([['208', 'Darth Vader'], ['332', 'Hulk'], MALEFICENT, ['309', 'Harley Quinn']]),
  },
];

export type Side = 'left' | 'right';
export interface Head extends Somebody {
  spot: Standing;
  side: Side;
  /** Outwards from the middle. */
  place: number;
  /** Goes off the edge of the screen. */
  last: boolean;
  /** The face, for a finger. */
  touch: Box;
  /** The middle of their name, under the chin. */
  tag: { x: number; y: number };
}

/** How big a head is: for the height there is for them, and for the width of the screen. */
const HEAD = { room: 0.3, wide: 0.128, tall: 0.29 };
/** How far down that height their eyes are. */
const EYES = { wide: 0.47, tall: 0.42 };
/** From the middle to the first nose, and the most from one nose to the next, in heads. */
const GAP = { wide: 0.42, tall: 0.17 };
const STEP = { wide: 1.22, tall: 0.8 };
/** From their eyes to where the shortest of them have run out. */
const BUST = 1.72;
/** The back of the head of whoever is last, from the nose, is off the screen. */
const BACK = 1.7;

export interface CrowdLayout {
  wide: boolean;
  height: number;
  title: Box & { size: number; step: number; lines: string[] };
  line: Box;
  buttons: Box;
  heads: Head[];
  /** Where the light is, and how far down there is nothing left of them. */
  light: { x: number; y: number; head: number };
  floor: number;
}

const TITLE = ['Every universe.', 'Every icon.'];
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

export function crowdLayout({
  width,
  height,
  top,
}: {
  width: number;
  height: number;
  /** Taken by the bar. */
  top: number;
}): CrowdLayout {
  // Six across a screen that is taller than it is wide would be a thin row in the middle of it.
  const wide = width >= 700 && width > height;
  const short = height < 720;
  const margin = width >= 700 ? 48 : 20;
  const lines = wide ? [TITLE.join(' ')] : TITLE;
  const longest = lines[0];
  const size = Math.floor(
    fitLine(longest, width - margin * 2, wide ? Math.min(118, height * 0.135) : height * 0.078),
  );
  const step = Math.ceil(size * (wide ? FLAME_LINE : 1));
  const title = {
    ...box(margin, top + (short ? 0 : wide ? 8 : 12), width - margin * 2, step * lines.length + (wide ? 0 : size * 0.2)), // prettier-ignore
    size,
    step,
    lines,
  };
  const line = box(margin, title.y + title.h + (wide ? 2 : 4), width - margin * 2, wide ? 28 : 48);
  const buttons = box(margin, line.y + line.h + (short ? 10 : 16), width - margin * 2, 52);
  const from = buttons.y + buttons.h + (short ? 6 : wide ? 14 : 10);
  const room = Math.max(280, height - from);

  const kind = wide ? 'wide' : 'tall';
  const head = Math.min(HEAD.room * room, HEAD[kind] * width);
  const y = from + EYES[kind] * room;
  const widest = width / 2 - GAP[kind] * head;
  // As few as reach the edge of the screen, and then as close to the middle as they can.
  const across = (n: number) => ((n - 1) * STEP[kind] + BACK) * head;
  const n = wide ? (across(3) >= widest ? 3 : 4) : 2;
  const first = Math.min(widest, across(n));
  const apart = Math.min(STEP[kind] * head, (first - head * 0.55) / (n - 1));
  const heads = (['left', 'right'] as const).flatMap((side) =>
    CAST[n - 2][side].flatMap((who, place): Head[] => {
      const out = first - place * apart;
      const x = side === 'left' ? out : width - out;
      const spot = stand(who.id, { x, y, size: head, looks: side === 'left' ? 'right' : 'left' });
      if (!spot) return [];
      const outward = side === 'left' ? -1 : 1;
      const wideAs = Math.min(apart, head * 1.2);
      return [
        {
          ...who,
          spot,
          side,
          place,
          last: place === n - 1,
          touch: box(outward < 0 ? x - wideAs : x, y - head * 0.8, wideAs, head * 1.8),
          tag: { x: x + outward * wideAs * 0.5, y: y + head * 1.02 },
        },
      ];
    }),
  );
  const floor = y + BUST * head;
  return {
    wide,
    height: Math.max(floor + head * 0.12, wide ? from + room : 0),
    title,
    line,
    buttons,
    heads,
    light: { x: width / 2, y, head },
    floor,
  };
}
