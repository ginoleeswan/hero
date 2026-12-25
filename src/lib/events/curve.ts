// How much an event was read about, day by day, as a line. It goes through every day there is a
// number for, and between two of them it is never higher or lower than both, because that would be
// a day that never happened.
export interface Day {
  date: string;
  views: number;
}

type Point = readonly [x: number, y: number];

/** The days of it in a box this big, with this much of the box left empty over the busiest. */
export function placed(days: readonly Day[], w: number, h: number, over = 0): Point[] {
  const most = Math.max(1, ...days.map((d) => d.views));
  const step = days.length > 1 ? w / (days.length - 1) : 0;
  return days.map((d, i) => [i * step, h - (d.views / most) * (h - over)]);
}

const n = (v: number) => (Math.round(v * 10) / 10).toString();

export function lineThrough(points: readonly Point[]): string {
  if (points.length === 0) return '';
  const rise = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0] || 1));
  const lean = points.map((_, i) => {
    const [a, b] = [rise[i - 1] ?? rise[i] ?? 0, rise[i] ?? rise[i - 1] ?? 0];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return points
    .map(([x, y], i) => {
      if (i === 0) return `M${n(x)},${n(y)}`;
      const [px, py] = points[i - 1];
      const third = (x - px) / 3;
      return `C${n(px + third)},${n(py + lean[i - 1] * third)} ${n(x - third)},${n(y - lean[i] * third)} ${n(x)},${n(y)}`; // prettier-ignore
    })
    .join('');
}

/** The ground under it as well. */
export const under = (points: readonly Point[], h: number): string =>
  points.length === 0
    ? ''
    : `${lineThrough(points)}L${n(points[points.length - 1][0])},${n(h)}L${n(points[0][0])},${n(h)}Z`;

/** Which of the days are the event's own, from the first to the last. */
export function daysOf(
  days: readonly Day[],
  from: string | null,
  to: string | null,
): [number, number] | null {
  // prettier-ignore
  if (!from) return null;
  const inIt = days.flatMap((d, i) => (d.date >= from && d.date <= (to ?? from) ? [i] : []));
  return inIt.length > 0 ? [inIt[0], inIt[inIt.length - 1]] : null;
}
