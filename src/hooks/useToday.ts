// What somebody has done today and on the days before it, signed in or not.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { getMyDailyStreak } from '../lib/db/dailies';
import { heroForDate, loadPackets, packetToday, type PacketHero } from '../lib/game/packets';
import { liveStreak } from '../lib/game/streak';
import { lastDays, todayPlan, type Day, type TodayPlan } from '../lib/profile/today';
import { loadAlbum, loadStreak } from './useDailyPacket';
import { useNextPacket } from './useNextPacket';

interface Known {
  date: string;
  streak: number;
  opened: boolean;
  called: boolean;
  days: ReadonlySet<string>;
  /** Today's packet, and whether whoever was in it was named. */
  hero: PacketHero | null;
  named: boolean;
}

export interface Today {
  streak: number;
  plan: TodayPlan;
  days: Day[];
  hero: PacketHero | null;
  named: boolean;
}

/** Null until it is known, so that nobody is told to do what they have done. */
export function useToday(): Today | null {
  const [known, setKnown] = useState<Known | null>(null);
  const next = useNextPacket();

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const date = packetToday();
      Promise.all([
        loadAlbum(),
        loadStreak(),
        getMyDailyStreak(),
        loadPackets().catch(() => null),
      ]).then(
        ([album, local, mine, packets]) => {
          if (!alive) return;
          setKnown({
            date,
            // Whoever played on this phone before they had an account keeps the longer one.
            streak: Math.max(liveStreak(local, date), mine.current),
            opened: date in album || mine.today.puzzle,
            called: mine.today.debate || mine.today.team_battle,
            days: new Set(Object.keys(album)),
            hero: packets && heroForDate(packets, date),
            named: !!album[date]?.finish,
          });
        },
        () => {
          if (alive) {
            setKnown({
              date,
              streak: 0,
              opened: false,
              called: false,
              days: new Set(),
              hero: null,
              named: false,
            });
          }
        },
      );
      return () => {
        alive = false;
      };
    }, []),
  );

  if (!known) return null;
  const { date, days } = known;
  // Today counts from the moment it is done, whichever of them the account heard about first.
  const streak = Math.max(known.streak, known.opened || known.called ? 1 : 0);
  const now = { ...known, streak };
  const { hero, named } = known;
  return { streak, plan: todayPlan(now, next), days: lastDays(date, now, days), hero, named };
}
