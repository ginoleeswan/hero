// One team battle, start to finish: which side you took, who you have sent, and
// what that comes to. The rules live in lib/clash; this keeps the state, saves a
// battle that is on this week's chart, and marks the daily done. The screen owns
// the timing.
import { useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { track } from '../lib/analytics';
import {
  clashDay,
  clashFor,
  clashSlug,
  handAfter,
  lineups,
  outcome,
  planClash,
  scoreOf,
  standouts,
  type Outcome,
  type Plan,
  type Squad,
  type Test,
} from '../lib/clash/clash';
import { recordDailyCompletion } from '../lib/db/dailies';
import { clashDateInWeek } from '../lib/week/week';

export type Side = 0 | 1;

interface Saved {
  side: Side;
  picks: number[];
}

export interface ClashSide {
  side: Side;
  mine: Squad;
  theirs: Squad;
  plan: Plan;
  /** What each of yours is best at, for the badge on their sticker. */
  badges: Test[];
}

const EMPTY: number[] = [];
/** Where a daily battle is kept. The week's chart reads these. */
export const clashKey = (date: string): string => `clash_v1_${date}`;

export function readClash(raw: string | null): Saved | null {
  try {
    const saved = JSON.parse(raw ?? 'null') as Saved | null;
    const ok = saved && (saved.side === 0 || saved.side === 1) && Array.isArray(saved.picks);
    return ok ? saved : null;
  } catch {
    return null;
  }
}

/** The battle set out from one side. */
export function setOut(squads: [Squad, Squad], side: Side, seed: string): ClashSide {
  const mine = squads[side];
  const theirs = squads[side === 0 ? 1 : 0];
  const plan = planClash(mine, theirs, seed);
  return { side, mine, theirs, plan, badges: standouts(mine.fighters, plan.tests) };
}

export function useClash(squads: [Squad, Squad]) {
  const slug = clashSlug(squads);
  const [today] = useState(() => clashDay());
  const daily = slug === clashSlug(clashFor(today));
  const date = clashDateInWeek(slug, today);
  const key = date && clashKey(date);

  /** False until a saved battle has been looked for, so the start does not flash. */
  const [loaded, setLoaded] = useState(key === null);
  const [state, setState] = useState<{ side: Side | null; picks: number[] }>({
    side: null,
    picks: EMPTY,
  });
  /** Rounds already decided when the page opened. */
  const [restored, setRestored] = useState(0);

  useEffect(() => {
    if (!key) return;
    let active = true;
    AsyncStorage.getItem(key)
      .catch(() => null)
      .then((raw) => {
        if (!active) return;
        const saved = readClash(raw);
        if (saved) {
          setState(saved);
          setRestored(saved.picks.length);
        }
        setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [key]);

  const { side, picks } = state;
  const set = useMemo(
    () => (side === null ? null : setOut(squads, side, slug)),
    [squads, side, slug],
  );
  const rounds = set?.plan.tests.length ?? 5;
  const finished = set !== null && picks.length >= rounds;

  const outcomes = useMemo<Outcome[]>(
    () =>
      set
        ? picks.map((pick, r) =>
            outcome(
              set.mine.fighters[pick],
              set.theirs.fighters[set.plan.foes[r]],
              set.plan.tests[r],
            ),
          )
        : [],
    [set, picks],
  );
  const hand = useMemo(
    () => (set && !finished ? handAfter(set.mine.fighters.length, picks) : EMPTY),
    [set, picks, finished],
  );
  const best = useMemo(
    () => (set && finished ? lineups(set.mine.fighters, set.theirs.fighters, set.plan).best : 0),
    [set, finished],
  );

  const save = useCallback(
    (next: Saved) => {
      setState(next);
      if (key) AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
    },
    [key],
  );

  /** Take a side, or take the other one and go again. */
  const take = useCallback(
    (next: Side) => {
      setRestored(0);
      save({ side: next, picks: EMPTY });
      track('clash_started', { daily });
    },
    [save, daily],
  );

  /** Send one of yours into the round that is waiting. */
  const send = useCallback(
    (fighter: number) => {
      if (!set || side === null || !hand.includes(fighter)) return;
      const next = [...picks, fighter];
      save({ side, picks: next });
      if (next.length < rounds) return;
      const won = next.filter(
        (pick, r) =>
          outcome(
            set.mine.fighters[pick],
            set.theirs.fighters[set.plan.foes[r]],
            set.plan.tests[r],
          ) === 'win',
      ).length;
      track('clash_finished', { won: won > rounds / 2, rounds_won: won, daily });
      if (daily) void recordDailyCompletion('team_battle');
    },
    [set, side, hand, picks, rounds, save, daily],
  );

  return {
    loaded,
    slug,
    daily,
    /** Whether it has a slot on this week's chart. */
    charted: date !== null,
    set,
    picks,
    outcomes,
    score: scoreOf(outcomes),
    hand,
    rounds,
    finished,
    restored,
    best,
    take,
    send,
  };
}
