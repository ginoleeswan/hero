// What it looks like when somebody uses a power. All of it is a second or two, it is over
// where it began, and none of it happens to anybody who would rather things kept still.
// Everything is in heads, so that it is as big on a phone as on a desk.
import type { Act } from '../../../lib/character/powers';

export type Frames = Keyframe[];
/** Something in the air round them: its look, where it starts from and what it does. */
export interface Bit {
  style: Record<string, string | number>;
  frames: Frames;
  ms: number;
  after?: number;
}
export interface Scene {
  /** One head, and the middle of theirs in the window. */
  u: number;
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Performance {
  ms: number;
  /** The light it is done in. */
  hue: string;
  them: (u: number) => Frames;
  /** Two more of them, who are only there for it. */
  others?: (u: number) => [Frames, Frames];
  window?: (u: number) => Frames;
  light?: Frames;
  /** The lettering that goes with it. */
  shout?: string;
  bits?: (s: Scene) => Bit[];
}

const at = (x: number, y = 0, scale = 1, turn = 0) =>
  `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${scale}) rotate(${turn}deg)`;
const REST = at(0);
const SOFT = 'cubic-bezier(0.4, 0, 0.2, 1)';
const OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
const HIT = 'cubic-bezier(0.7, 0, 0.9, 0.4)';

/** Knocked, once, and it settles. */
const shake = (u: number, from: number): Frames => [
  { transform: at(0), offset: 0 },
  { transform: at(0), offset: from },
  { transform: at(u * 0.045, -u * 0.02), offset: from + 0.06 },
  { transform: at(-u * 0.03, u * 0.014), offset: from + 0.16 },
  { transform: at(u * 0.014), offset: from + 0.28 },
  { transform: at(0), offset: from + 0.42 },
  { transform: at(0), offset: 1 },
];
/** Blue with cold, from not at all to as cold as it gets. */
const ice = (k: number) =>
  `sepia(${0.9 * k}) hue-rotate(${165 * k}deg) saturate(${1 + 0.5 * k}) brightness(${1 + 0.15 * k})`;
const PULSE: Frames = [{ opacity: 1 }, { opacity: 0.45, offset: 0.3 }, { opacity: 1 }];
const DIM: Frames = [
  { opacity: 1 },
  { opacity: 0.16, offset: 0.3 },
  { opacity: 0.16, offset: 0.72 },
  { opacity: 1 },
];
const FLICKER: Frames = [1, 0.68, 0.96, 0.74, 1, 0.7, 1].map((opacity) => ({ opacity }));

/** The same few places every time, so that nothing has to be worked out or kept. */
const SPREAD = [0.08, 0.62, 0.34, 0.86, 0.2, 0.74, 0.48, 0.95, 0.02, 0.55, 0.28, 0.8];
const LATER = [0, 0.42, 0.18, 0.6, 0.3, 0.08, 0.52, 0.24, 0.46, 0.12, 0.66, 0.36];

const lines = ({ w, h, u }: Scene, down: boolean): Bit[] =>
  SPREAD.map((p, i) => ({
    style: down
      ? { left: p * w, top: 0, width: 2, height: u * 0.7, background: 'linear-gradient(transparent, rgba(255,255,255,0.75))' }
      : { left: 0, top: p * h, width: u * 1.1, height: 2, background: 'linear-gradient(to right, rgba(255,255,255,0.8), transparent)' }, // prettier-ignore
    frames: [
      { transform: down ? at(0, -u) : at(w + u), opacity: 0.9 },
      { transform: down ? at(0, h + u) : at(-u * 1.4), opacity: 0.9 },
    ],
    ms: 420,
    after: 160 + LATER[i] * 1500,
  }));

const rings = ({ x, y, u }: Scene, colour: string, from = 0): Bit[] =>
  [0, 1, 2, 3].map((i) => ({
    style: { left: x - u, top: y - u, width: u * 2, height: u * 2, borderRadius: '50%', border: `${Math.max(2, u * 0.025)}px solid ${colour}` }, // prettier-ignore
    frames: [
      { transform: at(from, 0, 0.45), opacity: 0 },
      { transform: at(from, 0, 0.7), opacity: 0.9, offset: 0.18 },
      { transform: at(from, 0, 2.1), opacity: 0 },
    ],
    ms: 1500,
    after: i * 300,
  }));

/** Going up or coming down: sparks, bubbles, snow, or money. */
const drift = (
  { w, h, u }: Scene,
  look: (size: number) => Record<string, string | number>,
  up: boolean,
  size = 0.07,
): Bit[] =>
  SPREAD.map((p, i) => {
    const d = u * size * (0.7 + (i % 4) * 0.25);
    const sway = (i % 2 ? 1 : -1) * u * 0.2;
    return {
      style: { left: p * (w - d), top: up ? h : -d, width: d, height: d, ...look(d) },
      frames: [
        { transform: at(0), opacity: 0 },
        { transform: at(sway, (up ? -1 : 1) * h * 0.4), opacity: 1, offset: 0.35 },
        { transform: at(-sway * 0.5, (up ? -1 : 1) * (h + d * 2)), opacity: up ? 0 : 1 },
      ],
      ms: 1300 + (i % 3) * 180,
      after: LATER[i] * 900,
    };
  });

const burst = ({ u }: Scene, x: number, y: number, colour: string, after: number): Bit => ({
  style: {
    left: x - u * 1.6,
    top: y - u * 1.6,
    width: u * 3.2,
    height: u * 3.2,
    background: `radial-gradient(closest-side, #fffaf0 0%, ${colour} 22%, transparent 78%)`,
  },
  frames: [
    { transform: at(0, 0, 0.1), opacity: 1 },
    { transform: at(0, 0, 0.8), opacity: 0.95, offset: 0.35 },
    { transform: at(0, 0, 1.1), opacity: 0 },
  ],
  ms: 460,
  after,
});

const cut = ({ w, h, u }: Scene, i: number): Bit => ({
  style: {
    left: -w * 0.1,
    top: h * (0.3 + i * 0.2),
    width: w * 1.2,
    height: Math.max(3, u * 0.05),
    background: 'linear-gradient(to right, transparent, #fff 45%, #fff 60%, transparent)',
  },
  frames: [
    { transform: `rotate(${-24 + i * 9}deg) translateX(${-w}px)`, opacity: 1 },
    { transform: `rotate(${-24 + i * 9}deg) translateX(${w}px)`, opacity: 1 },
  ],
  ms: 260,
  after: 300 + i * 130,
});

const round = (colour: string, glow = colour) => () => ({ borderRadius: '50%', background: colour, boxShadow: `0 0 8px ${glow}` }); // prettier-ignore

export const ACTS: Record<Act, Performance> = {
  fly: {
    ms: 2600,
    hue: '#3f7fb8',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(0, u * 0.12, 1, 2), offset: 0.1, easing: OUT },
      { transform: at(u * 0.12, -u * 0.6, 1, -8), offset: 0.38, easing: SOFT },
      { transform: at(u * 0.04, -u * 0.48, 1, -5), offset: 0.58, easing: SOFT },
      { transform: at(u * 0.1, -u * 0.56, 1, -7), offset: 0.78, easing: SOFT },
      { transform: REST },
    ],
    bits: (s) => lines(s, true),
  },
  float: {
    ms: 2800,
    hue: '#7a4bc0',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.05, -u * 0.3, 1, -3), offset: 0.35, easing: SOFT },
      { transform: at(u * 0.06, -u * 0.24, 1, 3), offset: 0.7, easing: SOFT },
      { transform: REST },
    ],
    bits: (s) => drift(s, () => ({ borderRadius: '34% 46% 40% 52%', background: '#57507a', boxShadow: 'inset -3px -3px 0 rgba(0,0,0,0.35)' }), true, 0.16), // prettier-ignore
  },
  swing: {
    ms: 2200,
    hue: '#b5302b',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.9, -u * 0.35, 1, 14), offset: 0.3, easing: SOFT },
      { transform: at(u * 0.95, -u * 0.35, 1, -14), offset: 0.68, easing: SOFT },
      { transform: REST },
    ],
    bits: (s) => lines(s, false).filter((_, i) => i % 3 === 0),
  },
  smash: {
    ms: 1300,
    hue: '#c2402a',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.32, 0, 0.96, -8), offset: 0.3, easing: HIT },
      { transform: at(u * 0.42, 0, 1.16, 7), offset: 0.42, easing: OUT },
      { transform: at(u * 0.3, 0, 1.12, 4), offset: 0.62, easing: SOFT },
      { transform: REST },
    ],
    window: (u) => shake(u, 0.4),
    shout: 'smash',
    bits: (s) => [burst(s, s.x + s.u * 1.5, s.y + s.u * 0.2, 'rgba(255,150,60,0.9)', 500)],
  },
  strike: {
    ms: 1200,
    hue: '#3b6d86',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.26, 0, 1, -7), offset: 0.24, easing: HIT },
      { transform: at(u * 0.3, 0, 1.06, 6), offset: 0.4, easing: OUT },
      { transform: REST },
    ],
    shout: 'slice',
    bits: (s) => [0, 1, 2].map((i) => cut(s, i)),
  },
  toss: {
    ms: 1500,
    hue: '#3b6d86',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.22, 0, 1, -8), offset: 0.2, easing: HIT },
      { transform: at(u * 0.16, 0, 1.03, 5), offset: 0.34, easing: OUT },
      { transform: REST },
    ],
    // The real ones, off the sheet.
    bits: ({ x, y, u, w }) =>
      ['boomerang', 'bomb', 'star-knife', 'boomerang'].map((name, i) => ({
        style: { left: x, top: y - u * 0.3, width: u * 0.5, height: u * 0.5, background: `url(/backup/clue/${name}.avif) center / contain no-repeat` }, // prettier-ignore
        frames: [
          { transform: at(0, 0, 0.4), opacity: 0 },
          { transform: at(u * 0.5, (i - 1.5) * u * 0.12, 1, 160), opacity: 1, offset: 0.2 },
          { transform: at(w, (i - 1.5) * u * 0.5, 1, 760), opacity: 1 },
        ],
        ms: 620,
        after: 380 + i * 130,
      })),
  },
  dash: {
    ms: 1700,
    hue: '#e0761f',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.3, 0, 1, -6), offset: 0.16, easing: HIT },
      { transform: at(u * 6, 0, 1, 6), offset: 0.32, easing: 'step-end' },
      { transform: at(-u * 5), offset: 0.33, easing: 'linear' },
      { transform: at(-u * 5), offset: 0.55, easing: OUT },
      { transform: at(u * 0.16, 0, 1, 3), offset: 0.78, easing: SOFT },
      { transform: REST },
    ],
    shout: 'zoom',
    bits: (s) => lines(s, false),
  },
  dodge: {
    ms: 1500,
    hue: '#2f8f86',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.55, u * 0.08, 1, -15), offset: 0.28, easing: SOFT },
      { transform: at(u * 0.45, u * 0.02, 1, 10), offset: 0.62, easing: SOFT },
      { transform: REST },
    ],
    others: (u) =>
      [0.1, 0.18].map((late) => [
        { transform: REST, opacity: 0 },
        { transform: REST, opacity: 0.4, offset: late, easing: SOFT },
        { transform: at(-u * 0.55, u * 0.08, 1, -15), offset: 0.3 + late, opacity: 0.35 },
        { transform: at(u * 0.45, u * 0.02, 1, 10), offset: 0.64 + late, opacity: 0.25 },
        { transform: REST, opacity: 0 },
      ]) as unknown as [Frames, Frames],
  },
  vanish: {
    ms: 2600,
    hue: '#5f7f8c',
    them: () => [
      { opacity: 1, filter: 'blur(0px) brightness(1)' },
      { opacity: 0.5, filter: 'blur(5px) brightness(1.6)', offset: 0.16 },
      { opacity: 0.04, filter: 'blur(1px) brightness(1.6)', offset: 0.28 },
      { opacity: 0.04, filter: 'blur(1px) brightness(1.6)', offset: 0.7 },
      { opacity: 0.6, filter: 'blur(5px) brightness(1.6)', offset: 0.84 },
      { opacity: 1, filter: 'blur(0px) brightness(1)' },
    ],
  },
  shade: {
    ms: 2500,
    hue: '#4b3a7a',
    them: (u) => [
      { filter: 'brightness(1)', transform: REST, easing: SOFT },
      { filter: 'brightness(0.05)', transform: at(-u * 0.14, u * 0.08), offset: 0.3 },
      { filter: 'brightness(0.05)', transform: at(u * 0.12, u * 0.06), offset: 0.7, easing: SOFT },
      { filter: 'brightness(1)', transform: REST },
    ],
    light: DIM,
  },
  burn: {
    ms: 2200,
    hue: '#e2571b',
    them: (u) => [
      { filter: 'brightness(1) saturate(1)', transform: REST },
      { filter: 'brightness(1.3) saturate(1.4)', transform: at(0, 0, 1.04), offset: 0.25 },
      { filter: 'brightness(1.05) saturate(1.2)', transform: at(u * 0.02), offset: 0.45 },
      { filter: 'brightness(1.35) saturate(1.4)', transform: at(0, 0, 1.05), offset: 0.65 },
      { filter: 'brightness(1) saturate(1)', transform: REST },
    ],
    light: FLICKER,
    bits: (s) => drift(s, round('#ffb35c', '#ff7a1a'), true),
  },
  freeze: {
    ms: 2400,
    hue: '#2f8fc4',
    them: (u) => [
      { filter: ice(0), transform: REST },
      { filter: ice(1), transform: REST, offset: 0.25 },
      // A shiver, and not a rattle.
      ...[0.34, 0.41, 0.48, 0.55].map((offset, i) => ({
        filter: ice(1),
        transform: at((i % 2 ? -1 : 1) * u * 0.018),
        offset,
      })),
      { filter: ice(1), transform: REST, offset: 0.63 },
      { filter: ice(0), transform: REST },
    ],
    shout: 'freezing',
    bits: (s) => drift(s, round('#eaf7ff', '#9fd8ff'), false),
  },
  shock: {
    ms: 1500,
    hue: '#d08a1c',
    them: (u) => [
      { filter: 'brightness(1)', transform: REST },
      { filter: 'brightness(2.4)', transform: at(u * 0.03), offset: 0.16 },
      { filter: 'brightness(0.8)', transform: at(-u * 0.03), offset: 0.24 },
      { filter: 'brightness(2)', transform: at(u * 0.02), offset: 0.34 },
      { filter: 'brightness(1.1)', transform: REST, offset: 0.5 },
      { filter: 'brightness(1)', transform: REST },
    ],
    light: FLICKER,
    shout: 'zap',
    bits: (s) => [
      burst(s, s.x, s.y, 'rgba(255,221,120,0.7)', 120),
      burst(s, s.x + s.u * 0.4, s.y - s.u * 0.4, 'rgba(255,236,170,0.6)', 360),
    ],
  },
  blast: {
    ms: 1400,
    hue: '#cf4a24',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(u * 0.12, 0, 1.03, 3), offset: 0.26, easing: HIT },
      { transform: at(-u * 0.36, 0, 1, -7), offset: 0.38, easing: OUT },
      { transform: REST },
    ],
    window: (u) => shake(u, 0.34),
    shout: 'boom',
    bits: (s) => [burst(s, s.x + s.u * 1.5, s.y + s.u * 0.3, 'rgba(255,140,60,0.95)', 420)],
  },
  beam: {
    ms: 1900,
    hue: '#a3231c',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.06, u * 0.02, 1, 2), offset: 0.2 },
      { transform: at(-u * 0.1, u * 0.02, 1, 2), offset: 0.7, easing: SOFT },
      { transform: REST },
    ],
    light: PULSE,
    bits: ({ x, y, u, w }) => [
      {
        style: { left: x + u * 0.44, top: y - u * 0.06, width: w, height: u * 0.12, borderRadius: 99, background: 'linear-gradient(transparent, #ff4a2e 25%, #fff3e0 50%, #ff4a2e 75%, transparent)', boxShadow: `0 0 ${u * 0.2}px #ff3a1a`, transformOrigin: 'left center' }, // prettier-ignore
        frames: [
          { transform: 'scale(0, 0.4)', opacity: 1, easing: OUT },
          { transform: 'scale(1, 1)', opacity: 1, offset: 0.22 },
          { transform: 'scale(1, 0.7)', opacity: 1, offset: 0.4 },
          { transform: 'scale(1, 1.1)', opacity: 1, offset: 0.6 },
          { transform: 'scale(1, 0.8)', opacity: 1, offset: 0.8 },
          { transform: 'scale(1, 0)', opacity: 0 },
        ],
        ms: 1150,
        after: 330,
      },
    ],
  },
  mind: {
    ms: 2400,
    hue: '#7f3f9e',
    them: () => [
      { transform: REST, filter: 'brightness(1)', easing: SOFT },
      { transform: at(0, 0, 1.04), filter: 'brightness(1.18)', offset: 0.45, easing: SOFT },
      { transform: REST, filter: 'brightness(1)' },
    ],
    light: PULSE,
    bits: (s) => rings({ ...s, y: s.y - s.u * 0.4 }, 'rgba(238,205,255,0.85)'),
  },
  heal: {
    ms: 2200,
    hue: '#2c8a57',
    them: () => [
      { transform: REST, filter: 'brightness(1)', easing: SOFT },
      { transform: at(0, 0, 1.05), filter: 'brightness(1.28)', offset: 0.4, easing: SOFT },
      { transform: REST, filter: 'brightness(1)' },
    ],
    bits: (s) => drift(s, round('#b6ffd0', '#4fe08c'), true),
  },
  grow: {
    ms: 2600,
    hue: '#b3741d',
    them: () => [
      { transform: REST, easing: SOFT },
      { transform: at(0, 0, 0.36), offset: 0.26, easing: SOFT },
      { transform: at(0, 0, 0.36), offset: 0.36, easing: OUT },
      { transform: at(0, 0, 1.36), offset: 0.62, easing: SOFT },
      { transform: at(0, 0, 1.36), offset: 0.76, easing: SOFT },
      { transform: REST },
    ],
    window: (u) => shake(u, 0.5),
  },
  stretch: {
    ms: 1700,
    hue: '#4c8c2f',
    them: () => [
      { transform: 'scale(1, 1)', easing: SOFT },
      { transform: 'scale(1.5, 0.66)', offset: 0.24, easing: SOFT },
      { transform: 'scale(0.72, 1.3)', offset: 0.5, easing: SOFT },
      { transform: 'scale(1.12, 0.92)', offset: 0.72, easing: SOFT },
      { transform: 'scale(1, 1)' },
    ],
  },
  shift: {
    ms: 2200,
    hue: '#a23b72',
    them: () => [
      { transform: 'scale(1, 1)', filter: 'hue-rotate(0deg)', easing: SOFT },
      { transform: 'scale(0.05, 1)', filter: 'hue-rotate(0deg)', offset: 0.18, easing: SOFT },
      { transform: 'scale(-1, 1)', filter: 'hue-rotate(130deg)', offset: 0.36, easing: SOFT },
      { transform: 'scale(-0.05, 1)', filter: 'hue-rotate(130deg)', offset: 0.52, easing: SOFT },
      { transform: 'scale(1, 1)', filter: 'hue-rotate(250deg)', offset: 0.7, easing: SOFT },
      { transform: 'scale(1, 1)', filter: 'hue-rotate(360deg)' },
    ],
  },
  blink: {
    ms: 1900,
    hue: '#3457b0',
    them: (u) => [
      { transform: REST, opacity: 1 },
      { transform: at(0, 0, 0.8), opacity: 0, offset: 0.12, easing: 'step-end' },
      { transform: at(u * 1.3, 0, 0.8), opacity: 0, offset: 0.24 },
      { transform: at(u * 1.3), opacity: 1, offset: 0.32 },
      { transform: at(u * 1.3), opacity: 1, offset: 0.62 },
      { transform: at(u * 1.3, 0, 0.8), opacity: 0, offset: 0.7, easing: 'step-end' },
      { transform: at(0, 0, 0.8), opacity: 0, offset: 0.82 },
      { transform: REST, opacity: 1 },
    ],
    bits: (s) => [
      burst(s, s.x, s.y, 'rgba(150,180,255,0.8)', 80),
      burst(s, s.x + s.u * 1.3, s.y, 'rgba(150,180,255,0.8)', 450),
      burst(s, s.x, s.y, 'rgba(150,180,255,0.8)', 1540),
    ],
  },
  split: {
    ms: 2500,
    hue: '#2f6f9f',
    them: () => [{ transform: REST }, { transform: at(0, 0, 1.03), offset: 0.5 }, { transform: REST }], // prettier-ignore
    others: (u) =>
      [-1, 1].map((way) => [
        { transform: REST, opacity: 0, easing: OUT },
        { transform: at(way * u * 1.15, 0, 0.92), opacity: 0.8, offset: 0.34 },
        { transform: at(way * u * 1.15, 0, 0.92), opacity: 0.8, offset: 0.7, easing: SOFT },
        { transform: REST, opacity: 0 },
      ]) as unknown as [Frames, Frames],
  },
  ghost: {
    ms: 2700,
    hue: '#3f8e93',
    them: (u) => [
      { transform: REST, opacity: 1, easing: SOFT },
      { transform: at(u * 0.5, -u * 0.12, 1, 3), opacity: 0.3, offset: 0.32, easing: SOFT },
      { transform: at(-u * 0.5, -u * 0.12, 1, -3), opacity: 0.3, offset: 0.68, easing: SOFT },
      { transform: REST, opacity: 1 },
    ],
  },
  guard: {
    ms: 1700,
    hue: '#2f7f92',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.05, 0, 0.98), offset: 0.3, easing: OUT },
      { transform: at(0, 0, 1.05), offset: 0.5, easing: SOFT },
      { transform: REST },
    ],
    window: (u) => shake(u, 0.3),
    shout: 'clang',
    bits: ({ x, y, u }) => [
      {
        style: { left: x - u * 1.25, top: y - u * 1.35, width: u * 2.5, height: u * 2.5, borderRadius: '50%', border: '2px solid rgba(214,248,255,0.95)', background: 'radial-gradient(closest-side, transparent 62%, rgba(160,232,250,0.42))' }, // prettier-ignore
        frames: [
          { transform: at(0, 0, 0.6), opacity: 0, easing: OUT },
          { transform: at(0, 0, 1), opacity: 1, offset: 0.2 },
          { transform: at(0, 0, 1.04), opacity: 1, offset: 0.34 },
          { transform: at(0, 0, 1), opacity: 0.9, offset: 0.7 },
          { transform: at(0, 0, 1.2), opacity: 0 },
        ],
        ms: 1600,
      },
      burst({ x, y, u, w: 0, h: 0 }, x + u * 1.15, y - u * 0.2, 'rgba(180,240,255,0.9)', 480),
    ],
  },
  wave: {
    ms: 2600,
    hue: '#1f6fa3',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.12, -u * 0.18, 1, -5), offset: 0.25, easing: SOFT },
      { transform: at(u * 0.1, u * 0.1, 1, 4), offset: 0.5, easing: SOFT },
      { transform: at(-u * 0.06, -u * 0.12, 1, -3), offset: 0.75, easing: SOFT },
      { transform: REST },
    ],
    bits: (s) => drift(s, () => ({ borderRadius: '50%', border: '1.5px solid rgba(214,244,255,0.9)', background: 'rgba(180,230,255,0.22)' }), true, 0.12), // prettier-ignore
  },
  wind: {
    ms: 2200,
    hue: '#5b7a8c',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.18, 0, 1, -8), offset: 0.25, easing: SOFT },
      { transform: at(-u * 0.1, 0, 1, -5), offset: 0.5, easing: SOFT },
      { transform: at(-u * 0.2, 0, 1, -9), offset: 0.72, easing: SOFT },
      { transform: REST },
    ],
    bits: (s) => lines(s, false),
  },
  scream: {
    ms: 1900,
    hue: '#b03a5b',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(-u * 0.1, 0, 1, -4), offset: 0.14 },
      ...[0.28, 0.4, 0.52, 0.64].map((offset, i) => ({
        transform: at(u * (0.08 + (i % 2) * 0.025), 0, 1.04, i % 2 ? 1.5 : 3),
        offset,
      })),
      { transform: REST },
    ],
    bits: (s) => rings({ ...s, x: s.x + s.u * 0.7, y: s.y + s.u * 0.35 }, 'rgba(255,214,224,0.9)', 0), // prettier-ignore
  },
  coins: {
    ms: 2200,
    hue: '#9a7416',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(0, -u * 0.08, 1.04, -3), offset: 0.4, easing: SOFT },
      { transform: REST },
    ],
    bits: (s) => drift(s, () => ({ borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #fff1b0, #f2b632 45%, #a86a10)', boxShadow: '0 2px 4px rgba(0,0,0,0.35)' }), false, 0.17), // prettier-ignore
  },
  proud: {
    ms: 1300,
    hue: '#c25a22',
    them: (u) => [
      { transform: REST, easing: SOFT },
      { transform: at(0, -u * 0.12, 1.07, -3), offset: 0.4, easing: SOFT },
      { transform: REST },
    ],
    light: PULSE,
  },
};
