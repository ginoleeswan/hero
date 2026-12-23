// How a family tree is come upon: close up on whoever it is about, then back until there is all
// of it, with everybody arriving as there gets to be room for them, and then in again to the
// top of it at the size it is read at. From there on it is only a page. All of it is by how far
// somebody has scrolled, from 0 to 1, and none of it is waited for.
import type { Key } from '../landing/scroll';
import { INTO, type Seat, type Tree } from './tree';

export interface Shots {
  /** What the whole tree does. */
  camera: Key[];
  /** How many points of scrolling it is. */
  far: number;
  /** Where the branches come from, how far they go and when. */
  from: [x: number, y: number];
  reach: number;
  grows: [from: number, to: number];
  /** When somebody has got there. */
  arrives: (s: Pick<Seat, 'x' | 'y'>) => number;
  /** When there is anything to be read. */
  read: number;
}

/** Any further off than this and nobody knows who they are looking at. */
const FURTHEST = 0.42;
/** As near as this to the size of the page is the size of the page. */
const NEAR = 0.84;
const DRAWS_BACK = 'cubic-bezier(0.5, 0, 0.25, 1)';

const n = (v: number) => Number(v.toFixed(2));

export function shotsOf(
  { seats, height }: Pick<Tree, 'seats' | 'height'>,
  {
    width,
    above,
    screen,
    clear,
  }: {
    width: number;
    /** How far down the page from where it stops the tree starts. */
    above: number;
    screen: number;
    /** What has to be kept clear at the top, for what it is called. */
    clear: number;
  },
): Shots {
  const me = seats.find((s) => !s.member) ?? { x: width / 2, y: height / 2, w: 100 };
  const room = Math.max(200, screen - clear - 20);
  const middle = clear + room / 2;
  /** What to do to it for this point of it to be here on the screen, this much bigger. */
  const look = (s: number, [px, py]: [number, number], [qx, qy]: [number, number]) => ({
    s: Number(s.toFixed(4)),
    x: n(qx - width / 2 - s * (px - width / 2)),
    y: n(qy - above - height / 2 - s * (py - height / 2)),
  });
  // Him, with what he is called under him.
  const close = Math.max(1.12, Math.min((width * 0.62) / me.w, (room * 0.52) / me.w));
  const first = look(close, [me.x, me.y + me.w * 0.16], [width / 2, middle]);
  // The line goes on up out of the top of it.
  const fits = room / (height + INTO);
  // It is all there on the screen as it is, or it has to be further off for that.
  const whole = fits >= NEAR;
  const off = Math.max(FURTHEST, Math.min(1, fits));
  const spare = off * (height + INTO) - room;
  // Where there is still too much of it, whoever it is about is in the picture.
  const focus = spare > 0 ? Math.min(height - room / off / 2, Math.max(room / off / 2, me.y)) : (height - INTO) / 2; // prettier-ignore
  const all = look(off, [width / 2, focus], [width / 2, middle]);
  const back = whole ? 0.86 : 0.56;
  const reach = Math.max(...seats.map((s) => Math.hypot(s.x - me.x, s.y - me.y) + s.w * 1.4), height * 0.5); // prettier-ignore
  const grows: [number, number] = [0.05, back + 0.04];
  return {
    camera: whole
      ? [
          [0, first],
          [0.05, first, DRAWS_BACK],
          [back, { s: 1, x: 0, y: 0 }],
        ]
      : [
          [0, first],
          [0.04, first, DRAWS_BACK],
          [back, all],
          [back + 0.1, all, DRAWS_BACK],
          [1, { s: 1, x: 0, y: 0 }],
        ],
    far: Math.round(screen * (whole ? 0.95 : 1.35)),
    from: [me.x, me.y],
    reach: Math.ceil(reach),
    grows,
    arrives: (s) =>
      grows[0] + (grows[1] - grows[0]) * Math.min(0.86, (Math.hypot(s.x - me.x, s.y - me.y) / reach) * 0.94), // prettier-ignore
    read: whole ? 0.6 : 0.94,
  };
}
