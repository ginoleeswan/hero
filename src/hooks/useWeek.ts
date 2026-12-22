// The last seven days of the three daily games, for the chart. Everything about
// what you did is read from the device; only the debates' pairs come from the
// database, and the chart shows without them if that fails.
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDebatesBetween, todayIso } from '../lib/db/dailyDebate';
import { getHeroesByIds } from '../lib/db/heroes';
import { loadPackets } from '../lib/game/packets';
import { PLAIN_TINT } from '../lib/clash/clash';
import { figureOf } from '../lib/game/figures';
import { matchupVoteKey } from '../lib/home/matchupVote';
import {
  buildWeek,
  weekDates,
  type Face,
  type SavedClash,
  type WeekDay,
  type WeekDebate,
} from '../lib/week/week';
import { clashKey, readClash } from './useClash';
import { loadAlbum } from './useDailyPacket';

/** Slots that have been seen filling in, so each one does it once. */
const SEEN_KEY = 'week_seen_v1';

async function readMany(keys: string[]): Promise<Map<string, string>> {
  const pairs = await AsyncStorage.multiGet(keys).catch(() => []);
  const found = new Map<string, string>();
  for (const [key, value] of pairs) if (value !== null) found.set(key, value);
  return found;
}

async function loadDebates(dates: string[]): Promise<WeekDebate[]> {
  const rows = await getDebatesBetween(dates[dates.length - 1], dates[0]).catch(() => []);
  if (rows.length === 0) return [];
  const heroes = await getHeroesByIds([...new Set(rows.flatMap((r) => [r.heroAId, r.heroBId]))]);
  const byId = new Map(heroes.map((h) => [h.id, h]));
  const face = (id: string): Face | null => {
    const h = byId.get(id);
    if (!h) return null;
    const art = h.portrait_url ?? h.image_url ?? null;
    return { id, name: h.name, art, tint: figureOf(id)?.tint ?? PLAIN_TINT };
  };
  // A vote is filed under the day it was cast, which may be later than the debate.
  const keysFor = (r: (typeof rows)[number]) =>
    dates
      .filter((d) => d >= r.date)
      .flatMap((d) => {
        const at = new Date(`${d}T00:00:00Z`);
        return [
          { key: matchupVoteKey(r.heroAId, r.heroBId, at), a: r.heroAId, b: r.heroBId },
          { key: matchupVoteKey(r.heroBId, r.heroAId, at), a: r.heroBId, b: r.heroAId },
        ];
      });
  const votes = await readMany(rows.flatMap((r) => keysFor(r).map((k) => k.key)));
  return rows.flatMap((r) => {
    const a = face(r.heroAId);
    const b = face(r.heroBId);
    if (!a || !b) return [];
    const cast = keysFor(r).find((k) => votes.has(k.key));
    const side = cast && votes.get(cast.key);
    return [{ date: r.date, a, b, picked: cast ? (side === 'a' ? cast.a : cast.b) : null }];
  });
}

export function useWeek(): { week: WeekDay[] | null; fresh: string[]; refresh: () => void } {
  const [state, setState] = useState<{ week: WeekDay[] | null; fresh: string[] }>({
    week: null,
    fresh: [],
  });
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const mine = ++latest.current;
    const today = todayIso();
    const dates = weekDates(today);
    const packets = await loadPackets().catch(() => null);
    const [album, saved, debates] = await Promise.all([
      loadAlbum(),
      readMany([...dates.map(clashKey), SEEN_KEY]),
      loadDebates(dates),
    ]);
    const clashes: Record<string, SavedClash | undefined> = {};
    for (const date of dates) {
      clashes[date] = readClash(saved.get(clashKey(date)) ?? null) ?? undefined;
    }
    const week = buildWeek({ today, packets, album, clashes, debates });
    const on = week.flatMap((d) => d.slots.filter((s) => s.done).map((s) => `${d.date}:${s.game}`));
    const seen = new Set((saved.get(SEEN_KEY) ?? '').split(' '));
    if (mine !== latest.current) return;
    setState({ week, fresh: on.filter((key) => !seen.has(key)).reverse() });
    void AsyncStorage.setItem(SEEN_KEY, on.join(' ')).catch(() => {});
  }, []);

  // On focus, so coming back from a game fills its slot in.
  useFocusEffect(
    useCallback(() => {
      void refresh();
      return () => {
        latest.current += 1;
      };
    }, [refresh]),
  );

  return { ...state, refresh };
}
