// The one lamp the landing page is lit by. Everything on it is on the same dark stage, and
// what changes from one scene to the next is the colour of the light behind it.
import { SURFACE } from '../../constants/colors';

const rgba = (hex: string, a: number) =>
  `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;

/**
 * A light at this point, reaching this far. It goes through its own colour getting deeper,
 * never through grey: straight from orange to ink is brown for most of the way.
 */
export const lamp = (
  at: string,
  reach: string,
  [core, light, deep, last]: readonly [string, string, string, string],
): string =>
  `radial-gradient(${reach} at ${at}, ${rgba(core, 0.98)} 0%, ${rgba(light, 0.92)} 16%, ` +
  `${rgba(deep, 0.86)} 40%, ${rgba(last, 0.7)} 64%, ${rgba(last, 0.28)} 84%, ${rgba(last, 0)} 100%)`;

/**
 * A little film grain, or a gradient this long and dark shows its steps. Grey on average,
 * so that laid over something it makes it no lighter, and nobody can see where it starts.
 */
export const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 0 0 0 0 1'/></filter><rect width='180' height='180' filter='url(#n)'/></svg>",
)}")`;

export const INK = SURFACE.ink;
export const ink = (a: number) => rgba(SURFACE.ink, a);
