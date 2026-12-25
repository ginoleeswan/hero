// The sums behind the globe on the events page: where a place is on it from where you are looking,
// and how to get from looking at one place to looking at another.
import type { Ring } from './land';

const RAD = Math.PI / 180;

export interface Place {
  lat: number;
  lon: number;
}

/** Somewhere on a globe one across from the middle, and whether it is on this side of it. */
export type Spot = readonly [x: number, y: number, near: number];

export function lookingAt({ lat, lon }: Place): (lon: number, lat: number) => Spot {
  const [sin0, cos0, lon0] = [Math.sin(lat * RAD), Math.cos(lat * RAD), lon * RAD];
  return (lo, la) => {
    const [p, d] = [la * RAD, lo * RAD - lon0];
    const [sin, cos] = [Math.sin(p), Math.cos(p)];
    const over = cos * Math.cos(d);
    return [cos * Math.sin(d), -(cos0 * sin - sin0 * over), sin0 * sin + cos0 * over];
  };
}

/**
 * What to look at for a place to be this far up from the middle, as a share of the way to the
 * top. It is never so far that the place is at the very edge, where nothing can be made out.
 */
export const under = ({ lat, lon }: Place, up: number): Place => ({
  lat: lat - Math.asin(Math.min(0.92, Math.max(0, up))) / RAD,
  lon,
});

const around = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

/** Part of the way from one to the other, the short way round. */
export const between = (a: Place, b: Place, t: number): Place => ({
  lat: a.lat + (b.lat - a.lat) * t,
  lon: around(a.lon + around(b.lon - a.lon) * t),
});

/** How far there is to turn, in degrees. */
export const apart = (a: Place, b: Place): number =>
  Math.hypot(b.lat - a.lat, around(b.lon - a.lon));

/** Slow to start and slower to stop, as something heavy is. */
export const heavy = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** With a point every few degrees, so that a long straight coast goes round it and not through. */
export function fine(ring: Ring, step = 4): [number, number][] {
  return ring.flatMap(([lon, lat], i) => {
    const [toLon, toLat] = ring[(i + 1) % ring.length];
    const n = Math.max(1, Math.ceil(Math.hypot(toLon - lon, toLat - lat) / step));
    return Array.from({ length: n }, (_, k): [number, number] => [
      lon + ((toLon - lon) * k) / n,
      lat + ((toLat - lat) * k) / n,
    ]);
  });
}

/**
 * The part of a coast on this side, as one shape. What is over the horizon is put on the horizon,
 * so a continent that goes on round the back runs along the edge and does not cut across.
 */
export function nearSide(
  coast: [number, number][],
  at: ReturnType<typeof lookingAt>,
): [number, number][] | null {
  // prettier-ignore
  let any = false;
  const shape = coast.map(([lon, lat]): [number, number] => {
    const [x, y, near] = at(lon, lat);
    if (near > 0) {
      any = true;
      return [x, y];
    }
    const r = Math.hypot(x, y) || 1;
    return [x / r, y / r];
  });
  return any ? shape : null;
}
