// The sticker album: every packet so far, newest first, with what became of it.
// Everything it shows is on the device, so it works signed out and offline.
import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { stickersIn, type Album, type AlbumEntry } from '../lib/game/album';
import {
  heroForDate,
  loadPackets,
  packetDate,
  packetNumber,
  packetToday,
  type PacketData,
  type PacketHero,
} from '../lib/game/packets';
import { winPct, type GameStats } from '../lib/game/stats';
import { previousDay, type StreakState } from '../lib/game/streak';
import { loadAlbum, loadStats, loadStreak } from './useDailyPacket';

export interface AlbumDay {
  date: string;
  number: number;
  hero: PacketHero;
  /** Null while the packet is still sealed. */
  entry: AlbumEntry | null;
  today: boolean;
}

export interface AlbumMonth {
  key: string;
  name: string;
  days: AlbumDay[];
  stickers: number;
}

const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' });

/** Every packet from `today` back to the first, grouped by month. */
export function albumMonths(data: PacketData, album: Album, today: string): AlbumMonth[] {
  const months: AlbumMonth[] = [];
  const first = packetNumber(data.first);
  for (let number = packetNumber(today); number >= first; number--) {
    const date = packetDate(number);
    const hero = heroForDate(data, date);
    if (!hero) continue;
    const key = date.slice(0, 7);
    let month = months[months.length - 1];
    if (month?.key !== key) {
      const name = MONTH.format(new Date(`${date}T00:00:00Z`));
      const year = date.slice(0, 4);
      month = {
        key,
        name: year === today.slice(0, 4) ? name : `${name} ${year}`,
        days: [],
        stickers: 0,
      };
      months.push(month);
    }
    const entry = album[date] ?? null;
    if (entry?.finish) month.stickers += 1;
    month.days.push({ date, number, hero, entry, today: date === today });
  }
  return months;
}

export function useStickerAlbum() {
  const [data, setData] = useState<PacketData | null>(null);
  const [failed, setFailed] = useState(false);
  const [album, setAlbum] = useState<Album>({});
  const [stats, setStats] = useState<GameStats | null>(null);
  const [streak, setStreak] = useState<StreakState | null>(null);
  const [attempt, setAttempt] = useState(0);
  const today = packetToday();

  // On focus, so coming back from a packet shows the sticker it just earned.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([loadPackets(), loadAlbum(), loadStats(), loadStreak()]).then(
        ([packets, book, played, run]) => {
          if (!alive) return;
          setData(packets);
          setAlbum(book);
          setStats(played);
          setStreak(run);
          setFailed(false);
        },
        () => {
          if (alive) setFailed(true);
        },
      );
      return () => {
        alive = false;
      };
      // `attempt` is here to run it again.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [attempt]),
  );

  const months = useMemo(
    () => (data ? albumMonths(data, album, today) : null),
    [data, album, today],
  );
  return {
    months,
    failed,
    retry: () => setAttempt((n) => n + 1),
    stickers: stickersIn(album),
    played: stats?.played ?? 0,
    solved: stats ? winPct(stats) : 0,
    // What was saved is the run as of the last game, which may have lapsed since.
    streak:
      streak && (streak.lastDate === today || streak.lastDate === previousDay(today))
        ? streak.current
        : 0,
    best: streak?.max ?? 0,
  };
}
