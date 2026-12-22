// Team battles, played as five rounds: the squads, today's pairing, and the
// rules. All of it is pure and ships with the app, so a battle is on screen as
// soon as the page is and two people on the same day face the same line-up.
//
// How to add a squad or change the running order: docs/features/arena-and-matchups.md.
import { figureOf } from '../game/figures';
import { CLOUD } from '../game/packets';
import data from './squads.json';

/** What a round is decided on, in the order the stats are stored. */
export const TESTS = ['strength', 'speed', 'brains', 'toughness', 'power', 'skill'] as const;
export type Test = (typeof TESTS)[number];

export interface Fighter {
  id: string;
  name: string;
  /** 0 to 100, in TESTS order. */
  stats: number[];
  /** The painting's own background, darkened, for the light behind them. */
  tint: string;
  /** Width over height of their figure, or null when nobody has cut one out. */
  ar: number | null;
  /** Their painting, or the best picture there is of them. */
  art: string | null;
}

export interface Squad {
  id: string;
  name: string;
  fighters: Fighter[];
  /** A test whose stored numbers would crown the wrong member, so it is not used. */
  skip?: Test;
}

export type Outcome = 'win' | 'loss' | 'draw';

export interface Plan {
  /** The test for each round. All of them are shown from the start. */
  tests: Test[];
  /** Which of their fighters turns up in each round. Shown one at a time. */
  foes: number[];
}

type RawSquad = { id: string; name: string; fighters: string[]; skip?: string };
const FIGHTERS = data.fighters as Record<string, Pick<Fighter, 'name' | 'stats'> & { art: string }>;
/** Behind anybody whose painting's own colour is not known. */
export const PLAIN_TINT = '#24424f';

function squadFighter(id: string): Fighter {
  const { name, stats, art } = FIGHTERS[id];
  return {
    id,
    name,
    stats,
    ...(figureOf(id) ?? { ar: null, tint: PLAIN_TINT }),
    art: `${CLOUD}/${art}`,
  };
}

export const SQUADS: Squad[] = (data.squads as RawSquad[]).map((s) => ({
  id: s.id,
  name: s.name,
  skip: s.skip as Test | undefined,
  fighters: s.fighters.map(squadFighter),
}));
const BY_ID = new Map(SQUADS.map((s) => [s.id, s]));

/** Ids from when the line-ups came from the teams table, so old links still open. */
const RENAMED: Record<string, string> = {
  'justice-league-of-america': 'justice-league',
  'young-avengers': 'avengers',
  thunderbolts: 'suicide-squad',
  'injustice-league': 'legion-of-doom',
};
export const findSquad = (id: string): Squad | null => BY_ID.get(RENAMED[id] ?? id) ?? null;

const DAY_MS = 86_400_000;
/** The day the running order starts from. */
const FIRST = Date.UTC(2026, 11, 22);

export const clashDay = (now: number = Date.now()): string =>
  new Date(now).toISOString().slice(0, 10);

/** The two squads for a UTC date. The running order repeats when it runs out. */
export function clashFor(date: string): [Squad, Squad] {
  const n = Math.round((Date.parse(`${date}T00:00:00Z`) - FIRST) / DAY_MS);
  const { pairs } = data;
  const [a, b] = pairs[((n % pairs.length) + pairs.length) % pairs.length];
  return [BY_ID.get(a) as Squad, BY_ID.get(b) as Squad];
}

/** The battles that follow a date's, for somebody who has finished it. */
export const clashesAfter = (date: string, n: number): [Squad, Squad][] =>
  Array.from({ length: n }, (_, i) =>
    clashFor(clashDay(Date.parse(`${date}T00:00:00Z`) + (i + 1) * DAY_MS)),
  );

export const clashSlug = ([a, b]: [Squad, Squad]): string => `${a.id}-vs-${b.id}`;

/** "avengers-vs-justice-league" as two squads. Squad ids never contain "-vs-". */
export function parseClash(slug: string): [Squad, Squad] | null {
  const i = slug.indexOf('-vs-');
  if (i < 0) return null;
  const a = findSquad(slug.slice(0, i));
  const b = findSquad(slug.slice(i + 4));
  return a && b && a.id !== b.id ? [a, b] : null;
}

export const statFor = (f: Fighter, test: Test): number => f.stats[TESTS.indexOf(test)] ?? 0;

export function outcome(mine: Fighter, theirs: Fighter, test: Test): Outcome {
  const d = statFor(mine, test) - statFor(theirs, test);
  return d > 0 ? 'win' : d < 0 ? 'loss' : 'draw';
}

/** Who can still be sent. A squad smaller than the battle goes round again. */
export function handAfter(size: number, picks: number[]): number[] {
  const all = Array.from({ length: size }, (_, i) => i);
  const spent = picks.slice(Math.floor(picks.length / size) * size);
  return all.filter((i) => !spent.includes(i));
}

/** Wins for the best line-up there was, and the average over every line-up. */
export function lineups(mine: Fighter[], theirs: Fighter[], plan: Plan) {
  let best = 0;
  let total = 0;
  let count = 0;
  const walk = (picks: number[], wins: number) => {
    const round = picks.length;
    if (round === plan.tests.length) {
      best = Math.max(best, wins);
      total += wins;
      count += 1;
      return;
    }
    const foe = theirs[plan.foes[round]];
    for (const i of handAfter(mine.length, picks)) {
      walk([...picks, i], wins + (outcome(mine[i], foe, plan.tests[round]) === 'win' ? 1 : 0));
    }
  };
  walk([], 0);
  return { best, mean: total / count };
}

/** Small seeded generator, so a day's battle is the same for everybody. */
function seeded(text: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const TRIES = 110;
/** Rounds that matching badges to tests may win before a battle counts as solved. */
const EASY = 2;
/** Rounds won by somebody sending their squad out in any old order. */
const TARGET = 2.1;

/** Rounds won by sending each fighter to the test on their own badge. */
export function obvious(mine: Fighter[], theirs: Fighter[], plan: Plan): number {
  const badges = standouts(mine, plan.tests);
  return plan.tests.filter((test, r) => {
    const f = mine[badges.indexOf(test)];
    return f && outcome(f, theirs[plan.foes[r]], test) === 'win';
  }).length;
}

/**
 * The battle as seen from one side. Of a handful of seeded running orders it
 * keeps the one that is winnable by thinking and not by luck: a good line-up
 * exists, a random one takes about two rounds of five, sending everybody to the
 * test on their badge is not enough, and there are few ties.
 */
export function planClash(mine: Squad, theirs: Squad, seed: string): Plan {
  const biggest = Math.max(mine.fighters.length, theirs.fighters.length);
  const rounds = biggest > 3 ? 5 : 3;
  const tests = TESTS.filter((t) => t !== mine.skip && t !== theirs.skip);
  const random = seeded(`${seed}:${mine.id}`);
  let chosen: Plan | null = null;
  let score = -Infinity;
  for (let i = 0; i < TRIES; i++) {
    const foes: number[] = [];
    while (foes.length < rounds) {
      foes.push(...shuffled(Array.from(theirs.fighters.keys()), random));
    }
    const plan = { tests: shuffled(tests, random).slice(0, rounds), foes: foes.slice(0, rounds) };
    const { best, mean } = lineups(mine.fighters, theirs.fighters, plan);
    const ties = plan.tests.reduce(
      (n, t, r) =>
        n +
        mine.fighters.filter((f) => outcome(f, theirs.fighters[plan.foes[r]], t) === 'draw').length,
      0,
    );
    const easy = obvious(mine.fighters, theirs.fighters, plan);
    const value =
      (best > rounds / 2 ? 100 : 0) +
      Math.min(best, 4) * 2 -
      Math.abs(mean - (TARGET / 5) * rounds) * 3 -
      Math.max(0, easy - EASY) * 2.2 -
      ties * 0.3;
    if (value > score) {
      score = value;
      chosen = plan;
    }
  }
  return chosen as Plan;
}

/**
 * The one thing each fighter is known for next to their own squad, for the
 * small badge on their sticker. Strongest claims are settled first, so five
 * people do not all wear the same one.
 */
export function standouts(fighters: Fighter[], tests: Test[]): Test[] {
  const claims = fighters.flatMap((f, i) =>
    tests.map((test) => {
      const all = fighters.map((x) => statFor(x, test));
      const mean = all.reduce((a, b) => a + b, 0) / all.length;
      return { i, test, by: statFor(f, test) - mean };
    }),
  );
  claims.sort((a, b) => b.by - a.by);
  const badge: (Test | undefined)[] = fighters.map(() => undefined);
  for (const c of claims) {
    if (badge[c.i] === undefined && !badge.includes(c.test)) badge[c.i] = c.test;
  }
  return badge.map((b, i) => b ?? (claims.find((c) => c.i === i)?.test as Test));
}

export interface Score {
  mine: number;
  theirs: number;
}

export function scoreOf(outcomes: Outcome[]): Score {
  return {
    mine: outcomes.filter((o) => o === 'win').length,
    theirs: outcomes.filter((o) => o === 'loss').length,
  };
}
