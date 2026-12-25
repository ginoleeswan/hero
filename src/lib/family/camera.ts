// How a family tree is come upon: close up on whoever it is about, who then goes back to where
// they are in it while it grows out of them, up and down, with everybody arriving as it gets
// to them. Then in to the top of it, at the size it is read at, and from there on it is only a
// page. All of it is by how far somebody has scrolled, from 0 to 1, and none of it is waited
// for. Only the one face is ever big: to come back from it with all of the tree would be to
// throw everybody across the screen several times as fast as the finger that is doing it.
import type { Cue } from '../landing/clock';
import type { Key } from '../landing/scroll';
import { INTO, type Seat, type Tree } from './tree';

export interface Shots {
  /** What the whole tree does, if it does not all go on the screen. */
  camera: Key[] | null;
  /** What whoever it is about does in it. */
  me: Key[];
  /** How many points of scrolling it is. */
  far: number;
  /** Or how long it takes, and from when: once their face is well up on the screen. */
  cue: Cue;
  /** When the branches grow. */
  grows: [from: number, to: number];
  /** When somebody comes, and when they are there. */
  arrives: (s: Pick<Seat, 'x' | 'y'>) => [from: number, to: number];
  /** When there is anything to be read. */
  read: number;
}

/** Any further off than this and nobody knows who they are looking at. */
const FURTHEST = 0.42;
/** How far down the screen they are when it starts, by the clock: as soon as they can be seen,
 *  or whoever stops there has a page with what it is called and one head on it. */
const FACE = 0.92;
/** As near as this to the size of the page is the size of the page. */
const NEAR = 0.84;

const n = (v: number) => Number(v.toFixed(2));
/** When something that goes gently off and gently home has got this far. */
const whenAt = (far: number) => 0.5 - Math.sin(Math.asin(1 - 2 * Math.min(1, Math.max(0, far))) / 3); // prettier-ignore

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
  // The line goes on up out of the top of it.
  const fits = room / (height + INTO);
  // It is all there on the screen as it is, or it has to be further off for that.
  const whole = fits >= NEAR;
  const off = whole ? 1 : Math.max(FURTHEST, fits);
  const spare = off * (height + INTO) - room;
  // Where there is still too much of it, whoever it is about is in the picture.
  const focus = spare > 0 ? Math.min(height - room / off / 2, Math.max(room / off / 2, me.y)) : (height - INTO) / 2; // prettier-ignore
  const down = whole ? 0 : middle - above - height / 2 - off * (focus - height / 2);
  // Them, with what they are called under them, in the middle of the screen.
  const close = Math.max(1.12, Math.min((width * 0.62) / me.w, (room * 0.52) / me.w));
  const [x, y] = [
    width / 2 + off * (me.x - width / 2),
    above + height / 2 + off * (me.y - height / 2) + down,
  ];
  const big = {
    s: Number((close / off).toFixed(4)),
    x: n((width / 2 - x) / off),
    y: n((middle - me.w * 0.16 * close - y) / off),
  };
  const settles: [number, number] = whole ? [0.02, 0.58] : [0.02, 0.36];
  // It is on its way out of them before they are back in it, or there is a moment with nothing
  // on the page but somebody very small.
  const grows: [number, number] = whole ? [0.28, 0.88] : [0.15, 0.52];
  const takes = whole ? 0.2 : 0.14;
  const last = grows[1] - (whole ? 0.12 : 0.08);
  return {
    camera: whole
      ? null
      : [
          [0.56, { s: Number(off.toFixed(4)), y: n(down) }],
          [1, { s: 1, y: 0 }],
        ],
    me: [
      [settles[0], big],
      [settles[1], { s: 1, x: 0, y: 0 }],
    ],
    far: Math.round(screen * (whole ? 1 : 1.5)),
    cue: { long: whole ? 1700 : 2300, at: n(Math.max(0.05, FACE - middle / screen)) },
    grows,
    arrives: (s) => {
      const way = s.y < me.y ? me.y + INTO : height - me.y;
      const reached = whenAt(Math.abs(s.y - me.y) / Math.max(1, way));
      // Whoever is beside them comes from the middle out, and nobody all at once.
      const out = (Math.abs(s.x - me.x) / width) * 0.08;
      const from = Math.min(last, grows[0] + (grows[1] - grows[0]) * reached + out);
      return [from, from + takes];
    },
    read: whole ? 0.8 : 0.92,
  };
}
