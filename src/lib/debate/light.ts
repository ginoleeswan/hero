// The light somebody is standing in: the colour they were painted on, as a lamp behind
// them on a dark stage rather than as paint.
type Rgb = [number, number, number];
/** Bright in the middle, then the colour itself, then deeper, then nearly out. */
export type Light = readonly [core: string, light: string, deep: string, last: string];

/** The brand's own: what the landing page opens on. */
export const EMBER: Light = ['#ff9a4d', '#ee6420', '#a62c12', '#4a1518'];
const SKY = '#1f74a6';

/** How far out each of them is, and how strong. */
export const LIGHT_STOPS = [
  [0, 0, 0.98],
  [0.16, 1, 0.92],
  [0.4, 2, 0.86],
  [0.64, 3, 0.7],
  [0.84, 3, 0.28],
  [1, 3, 0],
] as const;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

export function lightOf(ground: string): Light {
  let [r, g, b] = rgb(ground);
  // Yellow with a light on it is glaring. Lamplight is what it would be on a dark stage.
  if (r > b * 1.6 && g > b * 1.6 && r > g * 0.85) [r, g, b] = [r * 0.97, g * 0.64, b * 0.4];
  // Pure blue is a screen with nothing on it. There is some sky in every blue light.
  if (b > r * 1.6 && g < b * 0.34) [g, b] = [b * 0.36, b * 0.78];
  // Pure green is the same. There is a little blue in it by lamplight, and a lot less of it.
  if (g > 140 && g > r * 1.6 && g > b * 1.6) [r, g, b] = [Math.max(r, g * 0.12), g * 0.66, Math.max(b, g * 0.36)]; // prettier-ignore
  const to = (k: number, lift = 0) =>
    `#${[r, g, b].map((v) => Math.round(Math.min(255, v * k + lift)).toString(16).padStart(2, '0')).join('')}`; // prettier-ignore
  return [to(0.86, 58), to(0.94), to(0.58), to(0.26, 6)];
}

/** Which way round the wheel, and how much of a colour it is at all. */
function hue(hex: string): { at: number; much: number } {
  const [r, g, b] = rgb(hex);
  const [most, least] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = most - least;
  if (d === 0) return { at: 0, much: 0 };
  const at = most === r ? (g - b) / d : most === g ? 2 + (b - r) / d : 4 + (r - g) / d;
  return { at: (at * 60 + 360) % 360, much: d / most };
}

/**
 * For two of them facing each other. Lit in the same colour they would be on the same side,
 * so then the one on the right has a warm light against a cold one, or the other way about.
 */
export function lightsFor(a: string, b: string): [Light, Light] {
  const [x, y] = [hue(a), hue(b)];
  const between = Math.abs(x.at - y.at);
  const near = Math.min(between, 360 - between) < 50;
  const plain = x.much < 0.25 && y.much < 0.25;
  if (!near && !plain) return [lightOf(a), lightOf(b)];
  const warm = x.much >= 0.25 && (x.at < 75 || x.at > 300);
  return [lightOf(a), warm ? lightOf(SKY) : EMBER];
}
