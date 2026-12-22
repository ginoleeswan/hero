// The rules of picking a fight: who sits where, and whose turn it is.
//
// Seats are the truth, holes and all. Somebody who is dropped leaves their own
// seat empty, so swapping one fighter in a full team is a tap to drop and a tap
// to pick, and the new one stands exactly where the old one did. The two sides
// everybody else reads, `a` and `b`, are the seats without the holes.
import type { Build, PickedHero, Side, Size } from './types';

export type Seat = PickedHero | null;

/** Whose friends or enemies go at the top of the deck. */
export interface Hint {
  kind: 'enemy' | 'teammate';
  hero: PickedHero;
}

export interface Table extends Build {
  seats: Record<Side, Seat[]>;
  hint: Hint | null;
}

export type Action =
  | { type: 'pick'; hero: PickedHero }
  | { type: 'drop'; id: string }
  | { type: 'size'; size: Size }
  | { type: 'turn'; side: Side }
  | { type: 'clear' }
  | { type: 'team'; heroes: PickedHero[] }
  | { type: 'dealt'; a: PickedHero[]; b: PickedHero[] }
  | { type: 'load'; size?: Size; a: PickedHero[]; b: PickedHero[]; turn?: Side };

export const MOST = 5;
export const otherSide = (side: Side): Side => (side === 'a' ? 'b' : 'a');
export const sizeOf = (n: number): Size => Math.min(MOST, Math.max(1, Math.round(n) || 1)) as Size;

const nobody = (size: Size): Seat[] => Array.from({ length: size }, () => null);
const isHere = (seat: Seat): seat is PickedHero => seat !== null;
const isOpen = (seats: Seat[]): boolean => seats.includes(null);

export function emptyTable(size: Size = 1, turn: Side = 'a'): Table {
  return { size, turn, a: [], b: [], seats: { a: nobody(size), b: nobody(size) }, hint: null };
}

/** Which side somebody is on, if they are on one. */
export const sideOf = ({ a, b }: Pick<Build, 'a' | 'b'>, id: string): Side | null =>
  a.some((h) => h.id === id) ? 'a' : b.some((h) => h.id === id) ? 'b' : null;

/** The side the next pick lands on: whose turn it is, or the other if that is full. */
export function openSide({ turn, seats }: Pick<Table, 'turn' | 'seats'>): Side | null {
  if (isOpen(seats[turn])) return turn;
  return isOpen(seats[otherSide(turn)]) ? otherSide(turn) : null;
}

/** Yours before theirs, and wherever it was if there is nothing left to fill. */
const firstOpen = (seats: Table['seats'], turn: Side): Side =>
  isOpen(seats.a) ? 'a' : isOpen(seats.b) ? 'b' : turn;

function hintFor({ turn, size, a, b }: Build): Hint | null {
  if (turn === 'b' && a[0]) return { kind: 'enemy', hero: a[0] };
  const mine = turn === 'a' ? a : b;
  return mine[0] && mine.length < size ? { kind: 'teammate', hero: mine[0] } : null;
}

/**
 * The table after a move. The hint stays put for as long as it makes sense,
 * because it decides what is at the top of the deck: working it out again on
 * every pick would shuffle the cards under somebody's finger.
 */
function after(was: Table, size: Size, turn: Side, seats: Table['seats']): Table {
  const next = {
    size,
    turn,
    a: seats.a === was.seats.a ? was.a : seats.a.filter(isHere),
    b: seats.b === was.seats.b ? was.b : seats.b.filter(isHere),
  };
  const { hint } = was;
  const holds =
    hint &&
    turn === was.turn &&
    sideOf(next, hint.hero.id) === (hint.kind === 'enemy' ? 'a' : turn);
  return { ...next, seats, hint: holds ? hint : hintFor(next) };
}

/** Into the empty seats, in order, leaving out anybody who already has one. */
function fill(t: Pick<Table, 'seats'>, side: Side, heroes: PickedHero[]): Table['seats'] {
  const seats = [...t.seats[side]];
  const taken = new Set([...t.seats.a, ...t.seats.b].filter(isHere).map((h) => h.id));
  let changed = false;
  for (const hero of heroes) {
    const at = seats.indexOf(null);
    if (at < 0) break;
    if (taken.has(hero.id)) continue;
    taken.add(hero.id);
    seats[at] = hero;
    changed = true;
  }
  return changed ? { ...t.seats, [side]: seats } : t.seats;
}

/** More or fewer seats. Empty ones go first, and then whoever is last. */
function resized(seats: Seat[], size: Size): Seat[] {
  const out = [...seats];
  while (out.length > size) {
    const hole = out.lastIndexOf(null);
    out.splice(hole < 0 ? out.length - 1 : hole, 1);
  }
  while (out.length < size) out.push(null);
  return out;
}

/** The same table back, by reference, whenever nothing has changed. */
export function reduce(t: Table, action: Action): Table {
  switch (action.type) {
    case 'pick':
    case 'team': {
      const side = openSide(t);
      if (!side) return t;
      const seats = fill(t, side, action.type === 'pick' ? [action.hero] : action.heroes);
      if (seats === t.seats) return t;
      const pass = !isOpen(seats[side]) && isOpen(seats[otherSide(side)]);
      return after(t, t.size, pass ? otherSide(side) : side, seats);
    }
    case 'drop': {
      const side = sideOf(t, action.id);
      if (!side) return t;
      const left = t.seats[side].map((h) => (h?.id === action.id ? null : h));
      return after(t, t.size, side, { ...t.seats, [side]: left });
    }
    case 'size': {
      if (action.size === t.size) return t;
      const seats = { a: resized(t.seats.a, action.size), b: resized(t.seats.b, action.size) };
      return after(t, action.size, firstOpen(seats, t.turn), seats);
    }
    case 'turn':
      return action.side === t.turn ? t : after(t, t.size, action.side, t.seats);
    case 'clear':
      return t.turn === 'a' && t.a.length + t.b.length === 0 ? t : emptyTable(t.size);
    case 'dealt': {
      const seats = fill({ seats: fill(t, 'a', action.a) }, 'b', action.b);
      return seats === t.seats ? t : after(t, t.size, firstOpen(seats, t.turn), seats);
    }
    case 'load': {
      const size = action.size ?? sizeOf(Math.max(action.a.length, action.b.length));
      const fresh = emptyTable(size);
      const seats = fill({ seats: fill(fresh, 'a', action.a) }, 'b', action.b);
      return after(fresh, size, action.turn ?? firstOpen(seats, 'b'), seats);
    }
  }
}

/** Where a fight that is being put together lives, so that a refresh, a shared
 *  link and Back from the fight all find it again. */
export function buildAddress({ size, a, b }: Build): string {
  const ids = (heroes: PickedHero[]) => heroes.map((h) => encodeURIComponent(h.id)).join(',');
  const parts = [
    size > 1 ? `size=${size}` : '',
    a.length ? `a=${ids(a)}` : '',
    b.length ? `b=${ids(b)}` : '',
  ].filter(Boolean);
  return `/compare/pick${parts.length ? `?${parts.join('&')}` : ''}`;
}
