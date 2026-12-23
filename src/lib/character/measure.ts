// How tall somebody is, and them up against a wall with it marked on, the way anybody is
// measured. It is drawn to the size their head is, so it is only as much of the wall as there
// is of them. Then the colours of their eyes and hair, as colours.
import { crownOf, looksOf, stand, topOf, type Standing } from '../debate/stand';
import { stands } from '../debate/stands';

/** Six feet three, however it was written down: 6'3, 6'3", 6 ft 3, or only as 191 cm. */
export function inchesOf(height: string[] | undefined): number | null {
  for (const said of height ?? []) {
    const feet = /^\s*(\d+)\s*(?:'|′|ft)\s*(\d+(?:\.\d+)?)?/.exec(said);
    if (feet) return Number(feet[1]) * 12 + Number(feet[2] ?? 0) || null;
    const metric = /^\s*([\d.,]+)\s*(cm|m|meters?|metres?)\b/i.exec(said);
    if (metric) {
      const n = Number(metric[1].replace(',', ''));
      return Math.round((metric[2].toLowerCase() === 'cm' ? n : n * 100) / 2.54) || null;
    }
  }
  return null;
}

export const feetOf = (inches: number): string => `${Math.floor(inches / 12)}′${inches % 12}″`;

export interface Mark {
  y: number;
  /** Every other one says how high it is. */
  label: string | null;
}
export interface Measured {
  spot: Standing;
  /** How far down their eyes are. */
  eyes: number;
  /** How far down the top of them is. */
  top: number;
  marks: Mark[];
}

/** From the eyes to the top of a head is this much of somebody, in inches, however it is drawn. */
const HEAD = 4.4;

export function measured(
  id: string,
  inches: number,
  { w, h }: { w: number; h: number },
): Measured | null {
  if (!stands(id)) return null;
  // One thin spike is not how tall anybody is, and hair that is flat is no reason to add any.
  const crown = Math.min(topOf(id), crownOf(id));
  const top = Math.round(h * 0.22);
  const size = Math.min(h * 0.27, w * 0.29, (h - top) / (crown + 1.15));
  const eyes = top + crown * size;
  const looks = looksOf(id);
  const spot = stand(id, { x: w * (looks === 'right' ? 0.7 : 0.42), y: eyes, size, looks });
  if (!spot) return null;
  const inch = size / HEAD;
  const marks: Mark[] = [];
  for (let at = Math.ceil(inches + top / inch) - 1; ; at--) {
    const y = top + (inches - at) * inch;
    if (y > h - 6 || at < 0) break;
    if (y > 6) marks.push({ y, label: at % 2 === 0 ? feetOf(at) : null });
  }
  return { spot, eyes, top, marks };
}

const COLOURS: [RegExp, string][] = [
  [/strawberry/, '#d89a6a'],
  [/blond/, '#dcb964'],
  [/auburn/, '#8a4022'],
  [/brown|chestnut/, '#6d4729'],
  [/black/, '#1d2126'],
  [/white/, '#fbf8f1'],
  [/silver/, '#bcc3c7'],
  [/gr[ea]y/, '#8d9599'],
  [/red/, '#b43c2b'],
  [/green/, '#4f8a4a'],
  [/blue/, '#3f7db3'],
  [/gold/, '#cc992d'],
  [/yellow/, '#e2b636'],
  [/hazel|amber/, '#a5722c'],
  [/purple|violet|indigo/, '#6c4b99'],
  [/pink|magenta/, '#d58aa4'],
  [/orange/, '#d8782f'],
];

/** The colour that somebody's eyes or hair are said to be, if it is one anybody could draw. */
export function swatchOf(said: string): string | null {
  const word = said.toLowerCase();
  return COLOURS.find(([name]) => name.test(word))?.[1] ?? null;
}
