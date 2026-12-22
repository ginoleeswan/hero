// The rules of the daily packet, as pure functions. No storage, no React, no
// scene: the hook replays a list of moves through here and draws the result.
//
// One object, one rule. A foil packet has five stickers on it. Peel one and it
// tells you something true about the hero inside, and tears the foil where it
// was. Name the wrong hero and you lose the next sticker anyway. Once all five
// are gone there is one last guess. The stickers you still have are your score.
import { CLUE_KINDS, type CastMember, type ClueKind, type PacketHero, type Side } from './packets';

export type Move =
  { type: 'peel'; kind: ClueKind } | { type: 'guess'; name: string } | { type: 'open' };

export type PacketStatus = 'playing' | 'won' | 'lost';

export interface PacketState {
  /** Stickers gone, in the order they went. */
  off: ClueKind[];
  /** Wrong names, in the order they were tried. */
  tried: string[];
  status: PacketStatus;
}

export const START: PacketState = { off: [], tried: [], status: 'playing' };

export const stickersLeft = (state: PacketState): number => CLUE_KINDS.length - state.off.length;

/** The sticker a wrong guess costs. */
export const nextToGo = (state: PacketState): ClueKind | undefined =>
  CLUE_KINDS.find((k) => !state.off.includes(k));

/** Apply one move. A move that makes no sense returns the state it was given. */
export function play(state: PacketState, move: Move, answer: string): PacketState {
  if (state.status !== 'playing') return state;
  if (move.type === 'open') return { ...state, status: 'lost' };
  if (move.type === 'peel') {
    return state.off.includes(move.kind) ? state : { ...state, off: [...state.off, move.kind] };
  }
  if (move.name === answer) return { ...state, status: 'won' };
  if (state.tried.includes(move.name)) return state;
  const tried = [...state.tried, move.name];
  const cost = nextToGo(state);
  return cost
    ? { ...state, tried, off: [...state.off, cost] }
    : { ...state, tried, status: 'lost' };
}

export const replay = (moves: Move[], answer: string): PacketState =>
  moves.reduce((state, move) => play(state, move, answer), START);

/** What the 1-10 result column records: 1 for a sealed packet, 6 for the last guess. */
export const resultScore = (state: PacketState): number => state.off.length + 1;

// ── what the wrong guesses have proved ──────────────────────────────────────

export interface Facts {
  world?: string;
  side?: Side;
  notWorlds: string[];
  notSides: Side[];
  /** The strongest wrong guess that was still weaker than the answer. */
  over?: CastMember;
  /** The weakest wrong guess that was still stronger. */
  under?: CastMember;
  /** A wrong guess exactly as powerful. */
  level?: CastMember;
}

export function factsFrom(tried: CastMember[], answer: CastMember): Facts {
  const facts: Facts = { notWorlds: [], notSides: [] };
  for (const g of tried) {
    if (g.world === answer.world) facts.world = g.world;
    else facts.notWorlds.push(g.world);
    if (g.side === answer.side) facts.side = g.side;
    else facts.notSides.push(g.side);
    if (g.power === answer.power) facts.level = g;
    else if (g.power < answer.power) {
      if (!facts.over || g.power > facts.over.power) facts.over = g;
    } else if (!facts.under || g.power < facts.under.power) facts.under = g;
  }
  return facts;
}

/** Whether someone could still be the answer, given what is known. */
export function stillPossible(who: CastMember, facts: Facts, tried: string[]): boolean {
  if (tried.includes(who.name)) return false;
  if (facts.world ? who.world !== facts.world : facts.notWorlds.includes(who.world)) return false;
  if (facts.side ? who.side !== facts.side : facts.notSides.includes(who.side)) return false;
  if (facts.level) return who.power === facts.level.power;
  if (facts.over && who.power <= facts.over.power) return false;
  return !(facts.under && who.power >= facts.under.power);
}

const SIDE_NOUN: Record<Side, string> = { g: 'hero', b: 'villain', n: 'loner' };

/** "DC too, also a hero, less powerful." */
export function compareLine(guess: CastMember, answer: CastMember): string {
  const world = guess.world === answer.world ? `${answer.world} too` : `Not ${guess.world}`;
  const side =
    guess.side === answer.side
      ? `also a ${SIDE_NOUN[answer.side]}`
      : `not a ${SIDE_NOUN[guess.side]}`;
  const power =
    guess.power === answer.power
      ? 'just as powerful'
      : guess.power > answer.power
        ? 'less powerful'
        : 'more powerful';
  return `${world}, ${side}, ${power}.`;
}

/** What is known so far, short enough to sit in the empty guess box. */
export function knownLine(facts: Facts): string | null {
  const noun = facts.side ? SIDE_NOUN[facts.side] : null;
  const who = facts.world ? `${facts.world} ${noun ?? 'character'}` : noun ? `A ${noun}` : null;
  const power = facts.level
    ? `as strong as ${facts.level.name}`
    : facts.under
      ? `weaker than ${facts.under.name}`
      : facts.over
        ? `stronger than ${facts.over.name}`
        : null;
  if (!who && !power) return null;
  if (!who) return `Someone ${power}`;
  return power ? `${who}, ${power}` : who;
}

// ── finding a name ──────────────────────────────────────────────────────────

/** Lower case, no accents: "Pokémon" and "pokemon" are the same to a player. */
const plain = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const squash = (s: string): string => plain(s).replace(/[^a-z0-9]/g, '');

/**
 * How well somebody's name fits what has been typed: 0 is best, -1 is not at all. Punctuation
 * and spacing never matter ("spiderman", "spider man"), and a real name finds the alias.
 */
export function nameRank(query: string): (who: { name: string; also?: string }) => number {
  const q = squash(query);
  const inside = (name: string) => name.split(/[^a-z0-9]+/).some((w) => w.startsWith(q));
  return (who) => {
    if (!q) return -1;
    if (squash(who.name).startsWith(q)) return 0;
    if (inside(plain(who.name))) return 1;
    if (!who.also) return -1;
    const also = plain(who.also);
    if (squash(also).startsWith(q)) return 2;
    return inside(also) ? 3 : -1;
  };
}

export interface Suggestion {
  who: CastMember;
  possible: boolean;
}

/**
 * Names for what has been typed. People who cannot be the answer are still listed, last,
 * so a name is never just missing.
 */
export function suggest(
  query: string,
  cast: CastMember[],
  facts: Facts,
  tried: string[],
  limit = 4,
): Suggestion[] {
  if (!squash(query)) return [];
  const rank = nameRank(query);
  return cast
    .map((who) => ({ who, at: rank(who), possible: stillPossible(who, facts, tried) }))
    .filter((s) => s.at >= 0)
    .sort(
      (a, b) =>
        Number(b.possible) - Number(a.possible) ||
        a.at - b.at ||
        a.who.name.length - b.who.name.length,
    )
    .slice(0, limit)
    .map(({ who, possible }) => ({ who, possible }));
}

// ── the ending ──────────────────────────────────────────────────────────────

export type Finish = 'gold' | 'foil' | 'plain';

/** The fewer clues it took, the rarer the sticker that goes in the album. */
export const finishFor = (left: number): Finish =>
  left === CLUE_KINDS.length ? 'gold' : left >= 3 ? 'foil' : 'plain';

const WON_LINE = [
  'Got it with nothing left.',
  'One sticker left. That was close.',
  'Two stickers left. Nicely done.',
  'Three stickers left. That one is foil.',
  'Four stickers left. That one is foil.',
  'All five left. That one is gold.',
];

export const endingLine = (state: PacketState): string =>
  state.status === 'won' ? WON_LINE[stickersLeft(state)] : 'This one got away.';

const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five'];

export const leftLine = (left: number): string =>
  left === 0
    ? 'No stickers left. Last guess.'
    : `${COUNT[left]} ${left === 1 ? 'sticker' : 'stickers'} left`;

/** Every name that can be typed. */
export const castOf = (data: { heroes: PacketHero[]; others: CastMember[] }): CastMember[] => [
  ...data.heroes,
  ...data.others,
];
