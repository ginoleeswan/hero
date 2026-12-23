import { ACTS } from '../../../src/components/web/character/acts';
import { offsetsOf, smoothly } from '../../../src/components/web/character/smoothly';

const numbers = (k: Keyframe) =>
  ['transform', 'opacity', 'filter'].flatMap((p) =>
    k[p] === undefined ? [] : (String(k[p]).match(/-?\d*\.?\d+/g) ?? []).map(Number),
  );
/** The hardest any one number changes speed where two of the browser's straight lines meet. */
const corners = (frames: Keyframe[]) => {
  const at = offsetsOf(frames);
  const all = frames.map(numbers);
  return all[0].map((_, n) => {
    const speed = all.slice(1).map((v, i) => (v[n] - all[i][n]) / Math.max(1e-6, at[i + 1] - at[i])); // prettier-ignore
    const fastest = Math.max(...speed.map(Math.abs));
    if (fastest === 0) return 0;
    return Math.max(...speed.slice(1).map((v, i) => Math.abs(v - speed[i]))) / fastest;
  });
};
const swaying: Keyframe[] = [
  { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 },
  { transform: 'translate(20px, 5px) rotate(4deg)', opacity: 0.4, offset: 0.3 },
  { transform: 'translate(-20px, 9px) rotate(-4deg)', opacity: 0.8, offset: 0.7 },
  { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 },
];

describe('one curve through all of it', () => {
  it('has no corners left in it', () => {
    expect(Math.max(...corners(swaying))).toBeGreaterThan(1);
    expect(Math.max(...corners(smoothly(swaying)))).toBeLessThan(0.35);
  });

  it('still goes everywhere it was told to, when it was told to', () => {
    const out = smoothly(swaying);
    const at = offsetsOf(swaying);
    swaying.forEach((k, i) => {
      const same = out.find((f) => Math.abs(Number(f.offset) - at[i]) < 1e-9);
      expect(same && numbers(same)).toEqual(numbers(k));
    });
  });

  it('leaves a blow as hard as it was, and what goes by at one speed alone', () => {
    const blow: Keyframe[] = [
      { opacity: 1, easing: 'ease-in' },
      { opacity: 0.2, offset: 0.4, easing: 'ease-out' },
      { opacity: 1 },
    ];
    expect(smoothly(blow).map((f) => f.easing)).toEqual(['ease-in', 'ease-out', undefined]);
    const by: Keyframe[] = [{ opacity: 0 }, { opacity: 1 }];
    expect(smoothly(by)).toBe(by);
  });

  it('does not slow down for the edge of the window on its way out of it', () => {
    const up: Keyframe[] = [0, 40, 100].map((y) => ({ transform: `translateY(${y}px)` }));
    const speed = (f: Keyframe[]) => numbers(f[f.length - 1])[0] - numbers(f[f.length - 2])[0];
    expect(speed(smoothly(up, true))).toBeGreaterThan(speed(smoothly(up)) * 2);
  });

  it.each(Object.entries(ACTS))('%s is in order, and ends where it began', (_, act) => {
    const all = [act.them(100), act.window?.(100), act.light, ...(act.others?.(100) ?? [])];
    for (const frames of all) {
      if (!frames) continue;
      const out = smoothly(frames);
      // Every stretch without an ease of its own has been given a curve.
      const bare = frames.slice(0, -1).filter((f) => f.easing === undefined).length;
      if (bare > 0) expect(out.length).toBeGreaterThan(frames.length);
      const at = offsetsOf(out);
      expect(at).toEqual([...at].sort((a, b) => a - b));
      expect(JSON.stringify(out)).not.toMatch(/NaN|undefined|\de-/);
      expect(numbers(out[out.length - 1])).toEqual(numbers(frames[frames.length - 1]));
    }
  });
});
