// Standing somebody up without the picture they were painted in: where to put the cut-out
// for their nose and eyes to be exactly here, with a head exactly this big.
import { figureOf } from '../game/figures';
import type { Box } from '../game/packetLayout';
import backs from './backs.json';
import crowns from './crowns.json';
import cutouts from './cutouts.json';
import faces from './faces.json';
import fronts from './fronts.json';

/** The nose (from the right when it is negative), the eyes and the head, in thousandths. */
const FACES = faces as unknown as Record<string, [number, number, number, number, string]>;
/** The cut-out in the painting it came from: left, top, width, height, in thousandths. */
const CUTOUTS = cutouts as unknown as Record<string, [number, number, number, number]>;

/** Whose hair, horns or hat goes up further than most, and how far above the eyes, in heads. */
const CROWNS = crowns as Record<string, number>;
export const crownOf = (id: string): number => CROWNS[id] ?? 1.2;

/** The highest a wing or a spike is worth making room for, in heads. */
const TALLEST = 2;
/**
 * How far above their eyes the very top of them is, counting one thin wing, which `crownOf`
 * does not: there is nothing for that to run into on a stage, but a card would cut it off.
 */
export function topOf(id: string): number {
  const [face, cut] = [FACES[id], CUTOUTS[id]];
  return face && cut ? Math.min(TALLEST, (face[1] - cut[1]) / face[2]) : 1.2;
}

/** Whose brow, visor or hat goes out past their nose, and how far, in heads. */
const FRONTS = fronts as Record<string, number>;
/** A visor with a beam coming out of it is no reason to be on the other side of the stage. */
const MOST = 0.24;
export const frontOf = (id: string): number => Math.min(MOST, FRONTS[id] ?? 0);

/**
 * How far behind their nose the top of their head goes, in heads, for the frames where it
 * comes up out of the top. Below nought, the painting ended it in a straight line.
 */
const BACKS = backs as Record<string, number>;
/** Hair or a cape that goes on for longer than this has to be cut off by something. */
const LONGEST = 2.1;
export const backOf = (id: string): number => Math.min(LONGEST, Math.abs(BACKS[id] ?? 1.7));

/** Whether all of the top of them is there to be seen, up out of a frame. */
export function whole(id: string): boolean {
  const back = BACKS[id] ?? 0;
  return figureOf(id) !== null && back >= 0 && back <= LONGEST && (CUTOUTS[id]?.[1] ?? 0) >= 6;
}

export interface Standing extends Box {
  /** Turned round, so that they look the right way. */
  flip: boolean;
  /** Which way the painting has them looking, before any of that. */
  painted: 'left' | 'right';
  /** The painting stopped in the middle of the back of their head, in a straight line. */
  cut: boolean;
  /** And here it stopped before the top of what is on their head. */
  capped: boolean;
}

/** Which way they look when nobody has turned them round. */
export const looksOf = (id: string): 'left' | 'right' =>
  (FACES[id]?.[0] ?? 1) < 0 ? 'left' : 'right';

/** On the left of the middle they look right, and on the right they look left. */
export function stand(
  id: string,
  { x, y, size, looks }: { x: number; y: number; size: number; looks: 'left' | 'right' },
): Standing | null {
  const [face, cut, figure] = [FACES[id], CUTOUTS[id], figureOf(id)];
  if (!face || !cut || !figure) return null;
  const leftward = face[0] < 0;
  const h = (size * cut[3]) / face[2];
  const w = h * figure.ar;
  // Measured as if everybody were painted looking right.
  const back = leftward ? 1000 - cut[0] - cut[2] : cut[0];
  const nose = ((leftward ? 1000 + face[0] : face[0]) - back) / cut[2];
  const eyes = (face[1] - cut[1]) / cut[3];
  return {
    x: looks === 'right' ? x - nose * w : x - (1 - nose) * w,
    y: y - eyes * h,
    w,
    h,
    flip: leftward !== (looks === 'left'),
    painted: leftward ? 'left' : 'right',
    cut: back < 6,
    capped: cut[1] < 6,
  };
}

/**
 * In a window this wide, where the painting stopped is best left at the side of it, or past
 * it. One that stopped a little way short goes over to the side. Any more than that and it
 * is left where it is, for whoever is drawing it to hide.
 */
export function atSide(spot: Standing, width: number, looks: 'left' | 'right'): Standing {
  if (!spot.cut) return spot;
  const short = looks === 'right' ? spot.x : width - spot.x - spot.w;
  if (short > width * 0.06) return spot;
  const x = short > 0 ? spot.x + (looks === 'right' ? -short : short) : spot.x;
  return { ...spot, x, cut: false };
}
