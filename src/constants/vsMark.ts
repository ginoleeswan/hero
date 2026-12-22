// The VS: the V and the S of the site's own lettering, one up and one down, and cut by the
// line that keeps the two sides apart. It is drawn, not a picture, so it is as sharp on a
// badge as it is across a stage, in any colour, and the line can carry on out of both ends of
// it for as far as there is anything to divide. Web, native and the shared picture all use this.

/** A point to go straight to, or the one a curve bends towards and then where it ends. */
type Step = readonly number[];

// Flame Regular's own two capitals, from the top left of each.
// prettier-ignore
const V: readonly Step[] = [[237, 641], [81, 195], [65, 150, 54, 127], [43, 104, 24, 86], [0, 64, 0, 36], [0, 20, 12, 10], [24, 0, 46, 0], [232, 0], [266, 0, 282, 12], [298, 23, 298, 52], [298, 65, 294, 72], [290, 80, 281, 91], [273, 100, 268, 108], [264, 117, 264, 129], [264, 153, 277, 195], [363, 476], [366, 484, 372, 484], [379, 484, 380, 477], [479, 195], [484, 181, 488, 162], [492, 144, 492, 129], [492, 117, 488, 108], [483, 100, 475, 91], [466, 80, 462, 72], [458, 65, 458, 52], [458, 23, 474, 12], [490, 0, 524, 0], [659, 0], [681, 0, 693, 10], [705, 20, 705, 36], [705, 64, 681, 86], [638, 126, 614, 195], [460, 641], [450, 672, 426, 689], [401, 706, 369, 706], [328, 706], [297, 706, 272, 688], [248, 671, 237, 641]];
// prettier-ignore
const S: readonly Step[] = [[76, 699], [53, 689, 36, 675], [20, 661, 17, 644], [13, 606, 13, 609], [7, 556, 1, 529], [0, 525, 0, 518], [0, 495, 18, 480], [37, 464, 61, 464], [77, 464, 90, 472], [104, 481, 112, 498], [139, 559, 170, 584], [201, 610, 250, 610], [287, 610, 308, 589], [330, 568, 330, 530], [330, 489, 295, 462], [260, 434, 186, 414], [14, 367, 14, 204], [14, 141, 47, 95], [80, 49, 138, 24], [196, 0, 269, 0], [342, 0, 406, 21], [460, 39, 469, 82], [470, 89, 474, 105], [476, 117, 479, 132], [482, 146, 485, 164], [486, 167, 486, 174], [486, 199, 468, 214], [449, 229, 425, 229], [411, 229, 399, 224], [387, 218, 381, 207], [357, 163, 332, 142], [307, 120, 266, 120], [223, 120, 195, 140], [167, 161, 167, 190], [167, 214, 180, 230], [194, 247, 225, 261], [256, 275, 315, 292], [406, 318, 457, 369], [508, 420, 508, 514], [508, 575, 475, 624], [442, 673, 384, 700], [325, 728, 251, 728], [143, 728, 76, 699]];

/** The box that it is drawn in. The line goes from the top of it to the bottom. */
export const VS_W = 678;
export const VS_H = 720;
export const VS_ASPECT = VS_W / VS_H;
export const VS_VIEWBOX = `0 0 ${VS_W} ${VS_H}`;
/** How far the line leans, for its height. */
export const VS_LEAN = 0.235;

/** How big the letters are in the box, and where each of them starts. */
const SIZE = 0.655;
const AT = { v: [-335, -312], s: [-8, -165] } as const;
/** From the line to the letter on each side of it, and how thick the line is. */
const GAP = 19;
export const VS_LINE = 13;

const round = (n: number) => Math.round(n * 10) / 10;
type Point = [number, number];

/** A letter, in the box, with whatever of it is past the line cut off. */
function cut(
  letter: readonly Step[],
  [x0, y0]: readonly [number, number],
  side: 1 | -1,
  lean: number,
) {
  // prettier-ignore
  const [cx, cy] = [VS_W / 2, VS_H / 2];
  const at = (x: number, y: number): Point => [cx + x0 + x * SIZE, cy + y0 + y * SIZE];
  /** How far on its own side of the cut a point is. */
  const clear = ([x, y]: Point) => side * (x - cx + (y - cy) * lean) * Math.cos(Math.atan(lean)) - GAP; // prettier-ignore
  const steps = letter.map((s) => (s.length === 2 ? [at(s[0], s[1])] : [at(s[0], s[1]), at(s[2], s[3])])); // prettier-ignore
  const said: string[] = [];
  const put = (cmd: string, ...points: Point[]) =>
    said.push(`${said.length ? cmd : 'M'}${points.map((p) => p.map(round).join(' ')).join(' ')}`);
  let from = steps[steps.length - 1].at(-1) as Point;
  for (const step of steps) {
    const to = step.at(-1) as Point;
    const bend = step.length === 2 ? step[0] : null;
    const [a, b] = [clear(from), clear(to)];
    const on = (t: number): Point => {
      const k = bend ?? [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      return [0, 1].map((i) => (1 - t) ** 2 * from[i] + 2 * t * (1 - t) * k[i] + t ** 2 * to[i]) as Point; // prettier-ignore
    };
    if (a >= 0 && b >= 0) {
      if (bend && said.length) put('Q', bend, to);
      else put('L', to);
    } else if (a >= 0 !== b >= 0) {
      // Where along it the line crosses.
      let [lo, hi] = [0, 1];
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (clear(on(mid)) >= 0 === a >= 0) lo = mid;
        else hi = mid;
      }
      put('L', on(lo));
      if (b >= 0) put('L', to);
    }
    from = to;
  }
  return `${said.join('')}Z`;
}

export interface VsPaths {
  v: string;
  s: string;
  line: string;
}
const made = new Map<number, VsPaths>();

/** The three pieces of it, for a line that leans this much. */
export function vsPaths(lean = VS_LEAN): VsPaths {
  const key = Math.round(lean * 200) / 200;
  const had = made.get(key);
  if (had) return had;
  const [cx, half] = [VS_W / 2, VS_H / 2];
  const end = (y: number, off: number) => `${round(cx - (y - half) * key + off)} ${y}`;
  const paths = {
    v: cut(V, AT.v, -1, key),
    s: cut(S, AT.s, 1, key),
    line: `M${end(0, -VS_LINE / 2)}L${end(0, VS_LINE / 2)}L${end(VS_H, VS_LINE / 2)}L${end(VS_H, -VS_LINE / 2)}Z`,
  };
  made.set(key, paths);
  return paths;
}

/** All of it as a picture, for whatever cannot draw: the cards other sites show for a link. */
export function vsMarkDataUri(letters: string, line: string): string {
  const { v, s, line: l } = vsPaths();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VS_VIEWBOX}"><path fill="${letters}" d="${v}"/><path fill="${letters}" d="${s}"/><path fill="${line}" d="${l}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
