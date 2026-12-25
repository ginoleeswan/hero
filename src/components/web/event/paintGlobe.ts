// The globe, as it is at this moment. It is a planet at night with the lights on in one place, so
// what is near the light is what can be made out.
import { fine, lookingAt, nearSide, type Place } from '../../../lib/events/globe';
import { LAND, SEAS } from '../../../lib/events/land';
import type { Light } from '../../../lib/debate/light';

const COASTS = LAND.map((ring) => fine(ring));
const LAKES = SEAS.map((ring) => fine(ring));

const rgba = (hex: string, a: number) =>
  `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;

export interface Globe {
  /** Its middle, and how big it is. */
  x: number;
  y: number;
  r: number;
}

/** A coast is rounder than the few points it is drawn from. */
function trace(g: CanvasRenderingContext2D, shape: [number, number][], { x, y, r }: Globe) {
  const n = shape.length;
  const mid = (i: number) => {
    const [a, b] = [shape[i % n], shape[(i + 1) % n]];
    return [x + ((a[0] + b[0]) / 2) * r, y + ((a[1] + b[1]) / 2) * r] as const;
  };
  g.moveTo(...mid(n - 1));
  for (let i = 0; i < n; i++) g.quadraticCurveTo(x + shape[i][0] * r, y + shape[i][1] * r, ...mid(i)); // prettier-ignore
  g.closePath();
}

export function paintGlobe(
  g: CanvasRenderingContext2D,
  size: { w: number; h: number; dpr: number },
  globe: Globe,
  looking: Place,
  /** Where the light is. It is the place itself that is lit, so it goes round with it. */
  lit: Place,
  light: Light,
  pins: readonly Place[],
) {
  const { x, y, r } = globe;
  const at = lookingAt(looking);
  const [px, py, near] = at(lit.lon, lit.lat);
  const there = [x + px * r, y + py * r] as const;
  const on = Math.max(0, Math.min(1, near * 4));
  g.setTransform(size.dpr, 0, 0, size.dpr, 0, 0);
  g.clearRect(0, 0, size.w, size.h);

  // The air round it, brightest over the light.
  const air = g.createRadialGradient(x, y, r * 0.97, x, y, r * 1.12);
  air.addColorStop(0, rgba(light[1], 0.34));
  air.addColorStop(0.35, rgba(light[2], 0.15));
  air.addColorStop(1, rgba(light[3], 0));
  g.fillStyle = air;
  g.beginPath();
  g.arc(x, y, r * 1.12, 0, Math.PI * 2);
  g.fill();

  g.save();
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.clip();
  const sea = g.createLinearGradient(0, y - r, 0, y + r * 0.2);
  sea.addColorStop(0, '#1b3a48');
  sea.addColorStop(0.4, '#11262f');
  sea.addColorStop(1, '#0b181e');
  g.fillStyle = sea;
  g.fillRect(x - r, y - r, r * 2, r * 2);

  const glow = (reach: number, stops: [number, string][]) => {
    const it = g.createRadialGradient(...there, 0, ...there, reach);
    for (const [where, colour] of stops) it.addColorStop(where, colour);
    return it;
  };
  g.fillStyle = glow(r * 0.62, [
    [0, rgba(light[1], 0.62 * on)],
    [0.34, rgba(light[2], 0.4 * on)],
    [1, rgba(light[3], 0)],
  ]);
  g.fillRect(x - r, y - r, r * 2, r * 2);

  const land = (shapes: [number, number][][]) => {
    g.beginPath();
    for (const coast of shapes) {
      const shape = nearSide(coast, at);
      if (shape) trace(g, shape, globe);
    }
  };
  land(COASTS);
  g.fillStyle = glow(r * 0.95, [
    [0, `rgba(245,235,220,${0.2 + 0.72 * on})`],
    [0.3, `rgba(245,226,204,${0.2 + 0.3 * on})`],
    [0.7, 'rgba(224,220,212,0.2)'],
    [1, 'rgba(224,220,212,0.13)'],
  ]);
  g.fill();
  land(LAKES);
  g.fillStyle = '#152d38';
  g.fill();
  g.restore();

  // The edge of it, against the dark.
  const edge = g.createLinearGradient(0, y - r, 0, y - r * 0.45);
  edge.addColorStop(0, rgba(light[0], 0.85));
  edge.addColorStop(1, rgba(light[1], 0));
  g.strokeStyle = edge;
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.stroke();

  for (const pin of pins) {
    const [dx, dy, seen] = at(pin.lon, pin.lat);
    if (seen < 0.06) continue;
    g.fillStyle = `rgba(245,235,220,${Math.min(0.9, seen * 3)})`;
    g.beginPath();
    g.arc(x + dx * r, y + dy * r, 3, 0, Math.PI * 2);
    g.fill();
  }
  if (on > 0) {
    g.fillStyle = `rgba(11,24,30,${0.92 * on})`;
    g.beginPath();
    g.arc(...there, 8, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = rgba(light[0], on);
    g.beginPath();
    g.arc(...there, 5, 0, Math.PI * 2);
    g.fill();
  }
}
