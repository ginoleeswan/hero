// State for the daily packet, shared by the native and web screens. Finds who is
// inside, restores a game in progress, plays each move through the rules, and
// writes the result to the streak, the stats and the album.
//
// A game is stored as its list of MOVES, not as a snapshot. The state is
// whatever replaying them gives, so the rules can change shape without a
// migration and a saved game can never disagree with them.
//
// Past packets stay playable and fill the album, but only today's counts for
// the streak and the stats: catching up must not be able to buy back a streak.
import { useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { track } from '../lib/analytics';
import { dailyRecordKey } from '../lib/bootSignal';
import { recordDailyCompletion } from '../lib/db/dailies';
import { getDailyDistribution, recordDailyResult } from '../lib/db/dailyStats';
import { addToAlbum, parseAlbum, stickersIn, type Album } from '../lib/game/album';
import {
  CLUE_KINDS,
  heroForDate,
  loadPackets,
  packetDate,
  packetNumber,
  packetToday,
  type CastMember,
  type ClueKind,
  type PacketData,
  type PacketHero,
} from '../lib/game/packets';
import {
  START,
  castOf,
  compareLine,
  factsFrom,
  finishFor,
  play,
  replay,
  resultScore,
  stickersLeft,
  type Move,
  type PacketState,
} from '../lib/game/packetRules';
import { buildShareGrid } from '../lib/game/shareGrid';
import {
  EMPTY_STATS,
  recordStats,
  type DailyDistribution,
  type GameStats,
} from '../lib/game/stats';
import { applyResult, EMPTY_STREAK, type StreakState } from '../lib/game/streak';

/** What is kept for a day. `status` is for the boot screen, which only wants to know if it is done. */
interface SavedPacket {
  moves: Move[];
  status: PacketState['status'];
}
const recordedKey = (date: string) => `dh_rec_v1_${date}`;
export const ALBUM_KEY = 'dh_album_v1';
export const SOUND_KEY = 'dh_sound_v1';
const STREAK_KEY = 'dh_streak_v1';
const STATS_KEY = 'dh_stats_v2';
/** The old game's stats. Its totals carry over; its chart counted something else. */
const OLD_STATS_KEY = 'dh_stats_v1';

const read = (key: string) => AsyncStorage.getItem(key).catch(() => null);
const write = (key: string, value: unknown) =>
  AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});

function parse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return (JSON.parse(raw) as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export async function loadStats(): Promise<GameStats> {
  const raw = await read(STATS_KEY);
  if (raw) return parse(raw, EMPTY_STATS);
  return { ...parse(await read(OLD_STATS_KEY), EMPTY_STATS), dist: [] };
}
export const loadStreak = async (): Promise<StreakState> =>
  parse(await read(STREAK_KEY), EMPTY_STREAK);
export const loadAlbum = async (): Promise<Album> => parseAlbum(await read(ALBUM_KEY));

export interface Turn {
  /** Counts up with every move this visit, so the same clue twice still reads as new. */
  id: number;
  /** The sticker this move cost, if any. */
  kind?: ClueKind;
  /** Set when a wrong name cost it. */
  wrong?: { name: string; compare: string };
}

export function useDailyPacket(requested?: string) {
  const [today] = useState(() => packetToday());
  const date = requested && requested < today ? requested : today;
  const isToday = date === today;

  const [data, setData] = useState<PacketData | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loadedDate, setLoadedDate] = useState<string | null>(null);
  const [moves, setMoves] = useState<Move[]>([]);
  /** This packet was already open when the page was. */
  const [restored, setRestored] = useState(false);
  const [turn, setTurn] = useState<Turn>({ id: 0 });
  const [streak, setStreak] = useState<StreakState>(EMPTY_STREAK);
  const [stats, setStats] = useState<GameStats>(EMPTY_STATS);
  const [album, setAlbum] = useState<Album>({});
  const [sound, setSound] = useState(true);
  const [distribution, setDistribution] = useState<DailyDistribution | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [packets, saved, streakNow, statsNow, albumNow, soundRaw] = await Promise.all([
        loadPackets(),
        read(dailyRecordKey(date)),
        loadStreak(),
        loadStats(),
        loadAlbum(),
        read(SOUND_KEY),
      ]);
      if (!active) return;
      const hero = heroForDate(packets, date);
      const past = parse<Partial<SavedPacket>>(saved, {}).moves ?? [];
      const done = hero ? replay(past, hero.name).status !== 'playing' : false;
      setData(packets);
      setMoves(past);
      setRestored(done);
      setTurn({ id: 0 });
      setStreak(streakNow);
      setStats(statsNow);
      setAlbum(albumNow);
      setSound(soundRaw !== 'false');
      setDistribution(null);
      setLoadedDate(date);
      if (date === today) track('daily_opened', { streak: streakNow.current });
    };
    load().catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [date, today, attempt]);

  const ready = data !== null && loadedDate === date;
  const hero: PacketHero | null = useMemo(
    () => (ready && data ? heroForDate(data, date) : null),
    [ready, data, date],
  );
  const cast = useMemo<CastMember[]>(() => (data ? castOf(data) : []), [data]);
  const state: PacketState = useMemo(
    () => (hero ? replay(moves, hero.name) : START),
    [hero, moves],
  );
  const finished = state.status !== 'playing';
  const left = stickersLeft(state);

  const facts = useMemo(
    () =>
      hero
        ? factsFrom(
            state.tried.flatMap((name) => cast.find((c) => c.name === name) ?? []),
            hero,
          )
        : { notWorlds: [], notSides: [] },
    [hero, cast, state.tried],
  );

  const finish = useCallback(
    (end: PacketState, who: PacketHero) => {
      const won = end.status === 'won';
      const kept = stickersLeft(end);
      setAlbum((prev) => {
        const next = addToAlbum(prev, date, {
          heroId: who.id,
          finish: won ? finishFor(kept) : null,
        });
        void write(ALBUM_KEY, next);
        return next;
      });
      if (!isToday) return;
      const score = resultScore(end);
      const nextStreak = applyResult(streak, date, won);
      const nextStats = recordStats(stats, date, won, score, CLUE_KINDS.length + 1);
      setStreak(nextStreak);
      setStats(nextStats);
      void write(STREAK_KEY, nextStreak);
      void write(STATS_KEY, nextStats);
      track('daily_finished', { won, attempts: score, streak: nextStreak.current });
      // The signed-in calendar. Playing counts, win or lose; a no-op signed out.
      void recordDailyCompletion('puzzle');
    },
    [date, isToday, streak, stats],
  );

  const commit = useCallback(
    (move: Move): PacketState | null => {
      if (!hero) return null;
      const next = play(state, move, hero.name);
      if (next === state) return null;
      const list = [...moves, move];
      setMoves(list);
      void write(dailyRecordKey(date), { moves: list, status: next.status } satisfies SavedPacket);
      if (next.status !== 'playing') finish(next, hero);
      return next;
    },
    [hero, state, moves, date, finish],
  );

  const peel = useCallback(
    (kind: ClueKind) => {
      const next = commit({ type: 'peel', kind });
      if (!next) return;
      setTurn((t) => ({ id: t.id + 1, kind }));
      track('daily_peel', { clue: kind, left: stickersLeft(next) });
    },
    [commit],
  );

  const guess = useCallback(
    (who: CastMember) => {
      const next = commit({ type: 'guess', name: who.name });
      if (!next || !hero) return;
      track('daily_guess', {
        attempt: next.tried.length + (next.status === 'won' ? 1 : 0),
        correct: next.status === 'won',
      });
      if (next.status === 'won') return;
      setTurn((t) => ({
        id: t.id + 1,
        kind: next.off.length > state.off.length ? next.off[next.off.length - 1] : undefined,
        wrong: { name: who.name, compare: compareLine(who, hero) },
      }));
    },
    [commit, hero, state.off.length],
  );

  const giveUp = useCallback(() => void commit({ type: 'open' }), [commit]);

  const toggleSound = useCallback(() => {
    setSound((on) => {
      void write(SOUND_KEY, !on);
      return !on;
    });
  }, []);

  // Send today's result to the shared pool once, then read back how everyone did.
  const score = resultScore(state);
  const won = state.status === 'won';
  useEffect(() => {
    if (!finished || !ready) return;
    let active = true;
    const sync = async () => {
      if (isToday && !(await read(recordedKey(date)))) {
        await recordDailyResult(date, won, score).catch(() => {});
        await write(recordedKey(date), 1);
      }
      const spread = await getDailyDistribution(date).catch(() => null);
      if (active) setDistribution(spread);
    };
    void sync();
    return () => {
      active = false;
    };
  }, [finished, ready, isToday, date, won, score]);

  const number = packetNumber(date);
  const shareText = useMemo(
    () => (finished ? buildShareGrid({ number, left, solved: won }) : ''),
    [finished, number, left, won],
  );
  /** The newest older packet still sealed, for "open one you missed". */
  const missed = useMemo(() => {
    if (!data) return null;
    const oldest = packetNumber(data.first);
    for (let n = packetNumber(today) - 1; n >= oldest; n--) {
      const day = packetDate(n);
      if (day !== date && !album[day]) return day;
    }
    return null;
  }, [data, today, date, album]);
  const clueText = useCallback(
    (kind: ClueKind) => hero?.clues[CLUE_KINDS.indexOf(kind)][1] ?? '',
    [hero],
  );

  return {
    status:
      failed || (ready && !hero)
        ? ('error' as const)
        : ready
          ? ('ready' as const)
          : ('loading' as const),
    retry: () => {
      setFailed(false);
      setAttempt((n) => n + 1);
    },
    date,
    today,
    isToday,
    number,
    hero,
    cast,
    state,
    left,
    facts,
    turn,
    finished,
    won,
    restored,
    finish: finishFor(left),
    streak,
    stats,
    album,
    stickerCount: stickersIn(album),
    distribution,
    missed,
    shareText,
    sound,
    toggleSound,
    clueText,
    peel,
    guess,
    giveUp,
  };
}
