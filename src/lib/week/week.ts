// The week as a sticker chart: seven days, three games a day, a sticker in every
// slot that has been played. Pure. What it is built from is already on the
// device, so the chart is right for somebody who has never signed in.
import {
  clashFor,
  clashSlug,
  outcome,
  planClash,
  scoreOf,
  type Fighter,
  type Outcome,
  type Squad,
} from '../clash/clash';
import type { Album } from '../game/album';
import type { Finish } from '../game/packetRules';
import { heroForDate, type PacketData, type PacketHero } from '../game/packets';

export const WEEK_DAYS = 7;
const DAY_MS = 86_400_000;

/** In the order they are played down the chart. */
export const GAMES = ['packet', 'battle', 'debate'] as const;
export type Game = (typeof GAMES)[number];

/** Somebody to put in a slot. With `photo`, there is no die-cut sticker of them. */
export interface Face {
  id: string;
  name: string;
  photo?: string | null;
}

export interface Slot {
  game: Game;
  /** Rooted path to play it, or to look at it again. */
  href: string;
  /** Played: there is a sticker in it. */
  done: boolean;
  /** The sticker when it is done, and who is printed on the page until then. */
  faces: Face[];
  /** A sealed packet is printed as itself: who is inside is the question. */
  packet: PacketHero | null;
  /** The packet was opened without naming them, so there is a gap in their shape. */
  away: boolean;
  finish: Finish;
  /** One line under the sticker. */
  note: string | null;
  /** The whole slot, read aloud. */
  label: string;
}

export interface WeekDay {
  date: string;
  /** "Today", "Yesterday", then the weekday. */
  name: string;
  /** "Mon", for where there is no room for the whole name. */
  short: string;
  /** "22 Dec" */
  day: string;
  today: boolean;
  slots: Slot[];
  /** All three. */
  full: boolean;
}

/** A battle as useClash saves it. */
export interface SavedClash {
  side: 0 | 1;
  picks: number[];
}

export interface WeekDebate {
  date: string;
  a: Face;
  b: Face;
  /** Who they said would win, if they said. */
  picked: string | null;
}

export interface WeekInput {
  today: string;
  /** Null when the file would not load. The other two games still show. */
  packets: PacketData | null;
  album: Album;
  /** By date. */
  clashes: Record<string, SavedClash | undefined>;
  debates: WeekDebate[];
}

/** The last seven dates, today first. */
export const weekDates = (today: string): string[] => {
  const end = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: WEEK_DAYS }, (_, i) =>
    new Date(end - i * DAY_MS).toISOString().slice(0, 10),
  );
};

/** The day in the last week that a battle was the daily one, so it can still be filled in. */
export const clashDateInWeek = (slug: string, today: string): string | null =>
  weekDates(today).find((date) => clashSlug(clashFor(date)) === slug) ?? null;

const WEEKDAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' });
const ABBREVIATED = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' });
const SHORT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** How a finished battle came out, or null if it was left part-way. */
export function clashResult(squads: [Squad, Squad], saved: SavedClash | undefined) {
  if (!saved) return null;
  const mine = squads[saved.side];
  const theirs = squads[saved.side === 0 ? 1 : 0];
  const plan = planClash(mine, theirs, clashSlug(squads));
  if (saved.picks.length < plan.tests.length) return null;
  const rounds: Outcome[] = [];
  for (const [r, pick] of saved.picks.entries()) {
    const us: Fighter | undefined = mine.fighters[pick];
    const them: Fighter | undefined = theirs.fighters[plan.foes[r]];
    if (!us || !them) return null;
    rounds.push(outcome(us, them, plan.tests[r]));
  }
  const score = scoreOf(rounds);
  return { mine, theirs, score };
}

const face = (f: { id: string; name: string }): Face => ({ id: f.id, name: f.name });

function packetSlot(date: string, today: boolean, input: WeekInput): Slot | null {
  const hero = input.packets && heroForDate(input.packets, date);
  if (!hero) return null;
  const entry = input.album[date];
  const caught = !!entry?.finish;
  return {
    game: 'packet',
    href: today ? '/play' : `/play?date=${date}`,
    done: caught,
    faces: entry ? [face(hero)] : [],
    packet: entry ? null : hero,
    away: !!entry && !caught,
    finish: entry?.finish ?? 'plain',
    note: entry ? (caught ? hero.name : 'Got away') : null,
    label: caught
      ? `Guess the Hero. You named ${hero.name}`
      : entry
        ? `Guess the Hero. ${hero.name} got away`
        : 'Guess the Hero. Sealed packet, open it',
  };
}

function battleSlot(date: string, today: boolean, input: WeekInput): Slot {
  const squads = clashFor(date);
  const pair = `${squads[0].name} against ${squads[1].name}`;
  const result = clashResult(squads, input.clashes[date]);
  const base = {
    game: 'battle' as const,
    href: today ? '/versus/team/today' : `/versus/team/${clashSlug(squads)}`,
    packet: null,
    away: false,
    finish: 'plain' as Finish,
  };
  if (!result) {
    return {
      ...base,
      done: false,
      faces: squads.map((s) => face(s.fighters[0])),
      note: null,
      label: `Team battle. ${pair}, still open`,
    };
  }
  const { mine, theirs } = result.score;
  const word = mine > theirs ? 'Won' : mine < theirs ? 'Lost' : 'Drew';
  return {
    ...base,
    done: true,
    faces: [face(result.mine.fighters[0])],
    finish: mine === 5 ? 'gold' : 'plain',
    note: `${word} ${mine}–${theirs}`,
    label: `Team battle. ${pair}. You ${word.toLowerCase()} ${mine} to ${theirs} with ${result.mine.name}`,
  };
}

function debateSlot(debate: WeekDebate): Slot {
  const { a, b, picked } = debate;
  const mine = picked === a.id ? a : picked === b.id ? b : null;
  return {
    game: 'debate',
    href: `/compare/${a.id}/${b.id}`,
    done: mine !== null,
    faces: mine ? [mine] : [a, b],
    packet: null,
    away: false,
    finish: 'plain',
    note: mine ? mine.name : null,
    label: mine
      ? `Debate. ${a.name} against ${b.name}. You said ${mine.name}`
      : `Debate. ${a.name} against ${b.name}, still open`,
  };
}

/** The chart, today first. A game with nothing on for a date leaves its slot out. */
export function buildWeek(input: WeekInput): WeekDay[] {
  const debates = new Map(input.debates.map((d) => [d.date, d]));
  return weekDates(input.today).map((date, i) => {
    const at = new Date(`${date}T00:00:00Z`);
    const debate = debates.get(date);
    const slots = [
      packetSlot(date, i === 0, input),
      battleSlot(date, i === 0, input),
      debate ? debateSlot(debate) : null,
    ].filter((s): s is Slot => s !== null);
    return {
      date,
      name: i === 0 ? 'Today' : i === 1 ? 'Yesterday' : WEEKDAY.format(at),
      short: i === 0 ? 'Today' : ABBREVIATED.format(at),
      day: SHORT.format(at),
      today: i === 0,
      slots,
      full: slots.length === GAMES.length && slots.every((s) => s.done),
    };
  });
}

export const stickersOn = (week: WeekDay[]): number =>
  week.reduce((n, d) => n + d.slots.filter((s) => s.done).length, 0);

/** The line under the title. */
export function weekLine(week: WeekDay[]): string {
  const got = stickersOn(week);
  const all = week.reduce((n, d) => n + d.slots.length, 0);
  const left = week[0]?.slots.filter((s) => !s.done && !s.away).length ?? 0;
  if (got === 0) return 'Three games a day. Play one and its sticker goes on the chart.';
  if (got === all) return 'Every slot filled. That is a perfect week.';
  if (left === 0) return 'All done today. The gaps are still open.';
  return left === 1 ? 'One left today.' : `${left === 2 ? 'Two' : 'Three'} left today.`;
}
