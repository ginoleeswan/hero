// The picture across the backs of the books, the way a collector's set has one: a slice of it
// on each, and all of it only when they are next to one another. Whoever the story is about is
// in the light, with whoever is on their side behind them and whoever is not facing them.
import shorn from '../debate/shorn.json';
import { crownOf, stand, whole } from '../debate/stand';
import { LAST, stands } from '../debate/stands';
import { worldOf } from '../matchmaker/deck';
import { closestFirst, type Group } from './circle';
import type { Placed } from './lineup';

/** All of the back of their head is there, and it does not stop in a straight line. */
const rounded = (id: string): boolean => whole(id) && !(id in shorn);

export interface Cast {
  /** On their side, and then not. The closest of each first. */
  with: string[];
  against: string[];
}

/**
 * Whoever can be painted next to somebody and have all of their head there. Only people from
 * the same world: Darth Vader once fought Superman, but he is not in the story.
 */
export function castOf(
  { id, publisher }: { id: string; publisher?: string | null },
  groups: Group[],
  kin: ReadonlySet<string>,
): Cast {
  const world = worldOf({ publisher });
  const enemies = groups.find((g) => g.key === 'enemy');
  const against = new Set(enemies?.people.map((p) => p.id));
  const taken = new Set([id]);
  const from = (group: Group | undefined): string[] =>
    group
      ? closestFirst(id, group, { kin, against })
          .filter((p) => worldOf(p) === world)
          .map((p) => p.id)
          .filter((o) => stands(o) && rounded(o) && !LAST.has(o) && !taken.has(o) && !!taken.add(o))
      : [];
  const foes = from(enemies);
  const friends = [
    ...from(groups.find((g) => g.key === 'ally')),
    ...from(groups.find((g) => g.key === 'teammate')),
  ];
  return { with: friends, against: foes };
}

/** All of them have to fit between the top of the books and where the titles start, in heads. */
const TALL = 2.36;
/** From where the titles start up to their eyes, which leaves room for a chin. */
const CHIN = 1.2;
/** From one of them to the next, at the least. */
const PITCH = 2.05;
/** From the middle of a head to the end of its nose, and to the end of the picture. */
const NOSE = 0.75;
const END = 1.02;
/** Everybody else is a step further back than they are. */
const BEHIND = 0.92;
/** However tall their hat is, nobody is much smaller than anybody else. */
const LEAST = 0.84;
/** On each side of them at the most, when all of it can be seen at once. */
const SIDE = 2;

/** From a nose back to an eye, and how much of a face has to be on the one book with it. */
const EYE = 0.36;
const CLEAR = 0.2;

/** Not where one book ends and the next begins: nobody looks good with a line down their eye. */
export function offSeam(eye: number, seams: number[], head: number, ways = [1, -1]): number {
  const room = (by: number) => Math.min(...seams.map((s) => Math.abs(s - eye - by)));
  let best = 0;
  for (let k = 0; k <= 8; k++) {
    for (const by of ways.map((way) => way * k * 0.04 * head)) {
      if (room(by) >= CLEAR * head) return by;
      if (room(by) > room(best)) best = by;
    }
  }
  return best;
}

export interface Across {
  head: number;
  /** The one it is about is first. */
  seats: Placed[];
  /** The middle of the light behind them. */
  light: { x: number; y: number };
}

export function across(
  id: string,
  cast: Cast,
  {
    widths,
    art,
    room,
  }: {
    /** Of every book there is. */
    widths: number[];
    /** How much of the height of them is for the picture. */
    art: number;
    /** How much of the shelf anybody sees at once. */
    room: number;
  },
): Across | null {
  if (!stands(id)) return null;
  const total = widths.reduce((a, b) => a + b, 0);
  const seams = widths.reduce<number[]>((at, w) => [...at, (at.at(-1) ?? 0) + w], [0]);
  const head = art / TALL;
  const eyes = art - CHIN * head;
  const put = (who: string, middle: number, looks: 'left' | 'right', near: boolean): Placed[] => {
    const size = Math.min(
      head * (near ? 1 : BEHIND),
      Math.max(head * LEAST, (eyes - 3) / crownOf(who)),
    );
    const way = looks === 'right' ? 1 : -1;
    const nose = middle + way * NOSE * size;
    const by = offSeam(nose - way * EYE * size, seams, size);
    const spot = stand(who, { x: nose + by, y: eyes, size, looks });
    return spot ? [{ id: who, spot, eyes }] : [];
  };

  const first = () => {
    const spot = stand(id, { x: 0, y: eyes, size: head, looks: 'right' });
    if (!spot) return null;
    const nose = -spot.x;
    const by = offSeam(nose - EYE * head, seams, head, [-1]);
    const seat = [{ id, spot: { ...spot, x: by }, eyes }];
    return { seat, middle: nose + by - NOSE * head };
  };

  const [friends, foes] = [[...cast.with], [...cast.against]];
  // Nobody left on one side is no reason for a hole in it.
  const friend = () => friends.shift() ?? foes.pop();
  const foe = () => foes.shift() ?? friends.pop();
  const people = friends.length + foes.length;
  const all = total <= room + 1;
  // The painting of some of them stops at the back of their head. That goes where the first book
  // does, so it is the book that stops, and everybody else is in front of them.
  const self = rounded(id) ? null : first();
  const middle = self ? self.middle : Math.min(room, total) / 2;
  const past = total - middle - END * head;
  const fits = Math.max(0, Math.floor(past / (PITCH * head)));
  const seats: Placed[] = self ? self.seat : put(id, middle, 'right', true);
  if (all && !self) {
    const n = Math.min(fits, SIDE, Math.floor(people / 2));
    const step = n > 0 ? Math.min(PITCH * 1.2 * head, past / n) : 0;
    for (let i = 1; i <= n; i++) {
      const [a, b] = [friend(), foe()];
      if (a) seats.push(...put(a, middle - step * i, 'right', false));
      if (b) seats.push(...put(b, middle + step * i, 'left', false));
    }
  } else {
    // Whoever is with them has their back, if any of that shows.
    const back = self ? 0 : Math.max(0, Math.floor((middle - END * head) / (PITCH * head)));
    for (let i = 1; i <= Math.min(back, SIDE, friends.length); i++) {
      seats.push(...put(friends.shift() ?? '', middle - PITCH * 1.1 * head * i, 'right', false));
    }
    // And one after another for whoever goes on: face to face, and then the next two.
    const n = Math.min(fits, friends.length + foes.length);
    const step = n > 0 ? past / fits : 0;
    for (let i = 1; i <= n; i++) {
      const who = i % 2 ? foe() : friend();
      if (who) seats.push(...put(who, middle + step * i, i % 2 ? 'left' : 'right', false));
    }
  }
  return { head, seats, light: { x: middle + head * 0.2, y: eyes } };
}

/** To whole pixels, or there is a line of light between two of them. */
export function snapped(widths: number[]): number[] {
  let [at, drawn] = [0, 0];
  return widths.map((w) => {
    at += w;
    const px = Math.round(at) - drawn;
    drawn += px;
    return px;
  });
}

export interface Titled {
  lines: string[];
  size: number;
}

const LINE = 1.16;

/** As big as it can be on the back of a book, over as few lines as that takes. */
export function titled(
  said: string,
  {
    long,
    across: wide,
    most,
    measure,
  }: { long: number; across: number; most: number; measure: (text: string) => number },
): Titled {
  const words = said.split(' ');
  /** Every way of breaking it, and the one with the shortest longest line. */
  const broken = (from: number, n: number): { lines: string[]; w: number } => {
    if (n === 1) {
      const line = words.slice(from).join(' ');
      return { lines: [line], w: measure(line) };
    }
    let best: { lines: string[]; w: number } | null = null;
    for (let to = from + 1; to <= words.length - n + 1; to++) {
      const line = words.slice(from, to).join(' ');
      const rest = broken(to, n - 1);
      const w = Math.max(measure(line), rest.w);
      if (!best || w < best.w) best = { lines: [line, ...rest.lines], w };
    }
    return best ?? broken(from, 1);
  };
  let best: Titled = { lines: [said], size: 0 };
  for (let n = 1; n <= Math.min(3, words.length); n++) {
    const { lines, w } = broken(0, n);
    const size = Math.min(most, long / w, wide / (n * LINE));
    if (size > best.size + 0.5) best = { lines, size };
  }
  return best;
}
