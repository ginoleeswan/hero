// A browser goes between two keyframes at one speed unless it is told not to, so anything with a
// few of them changes direction in the middle of a frame, over and over: which is what jitter is.
// This puts one curve through all of them instead. Whatever has been given an ease of its own,
// for a blow that is meant to land, is left as it is.
import { gone, speedsOf } from '../../../lib/curve';

const PROPS = ['transform', 'opacity', 'filter'] as const;
type Prop = (typeof PROPS)[number];
/** Enough straight lines for nobody to see that they are. */
const PIECES = 10;
const NUMBER = /-?\d*\.?\d+/g;

const said = (k: Keyframe, prop: Prop) => (k[prop] === undefined ? null : String(k[prop]));
const numbers = (v: string) => (v.match(NUMBER) ?? []).map(Number);
const shape = (v: string) => v.replace(NUMBER, '#');

/** When each of them is: whoever does not say is evenly between the ones that do. */
export function offsetsOf(frames: Keyframe[]): number[] {
  const at = frames.map((f, i) =>
    typeof f.offset === 'number' ? f.offset : i === 0 ? 0 : i === frames.length - 1 ? 1 : null,
  );
  return at.map((t, i) => {
    if (t !== null) return t;
    let [a, b] = [i, i];
    while (at[a] === null) a--;
    while (at[b] === null) b++;
    return at[a]! + ((at[b]! - at[a]!) * (i - a)) / (b - a);
  });
}

/** `passing` is for something that was going before it is seen, and goes on after it. */
export function smoothly(frames: Keyframe[], passing = false): Keyframe[] {
  if (frames.length < 3) return frames;
  const at = offsetsOf(frames);
  const props = PROPS.filter((p) => frames.every((f) => said(f, p) !== null));
  // Something only some of them mention, or that is not the same kind of thing all the way, is
  // for the browser to work out.
  const same = PROPS.every((p) => props.includes(p) || frames.every((f) => said(f, p) === null));
  const alike = props.every((p) => new Set(frames.map((f) => shape(said(f, p)!))).size === 1);
  if (!same || !alike) return frames;

  const last = frames.length - 1;
  const eased = (i: number) => frames[i]?.easing !== undefined;
  const tracks = props.map((prop) => {
    const all = frames.map((f) => numbers(said(f, prop)!));
    const speeds = all[0].map((_, n) => {
      const run = speedsOf({ at, values: all.map((v) => v[n]), comes: passing, goes: passing });
      // Whatever comes in or goes out on an ease of its own is still in between.
      return run.map((v, i) => ((i > 0 && eased(i - 1)) || (i < last && eased(i)) ? 0 : v));
    });
    return { prop, all, speeds, like: shape(said(frames[0], prop)!) };
  });

  return frames.flatMap((frame, i): Keyframe[] => {
    if (i === last || eased(i)) return [{ ...frame, offset: at[i] }];
    const long = at[i + 1] - at[i];
    return Array.from({ length: PIECES }, (_, j) => {
      const t = j / PIECES;
      const now: Keyframe = { offset: at[i] + long * t };
      for (const { prop, all, speeds, like } of tracks) {
        const values = all[i].map((a, n) => {
          const far = all[i + 1][n] - a;
          if (far === 0) return a;
          const [out, home] = [speeds[n][i], speeds[n][i + 1]].map((v) => (v * long) / far);
          return a + far * gone(t, out, home);
        });
        let n = 0;
        now[prop] = like.replace(/#/g, () => String(Number(values[n++].toFixed(4))));
      }
      return now;
    });
  });
}
