// Whether somebody without an account has been here before, from what the daily game keeps
// on their device: the landing page greets them with where they left off.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { packetToday } from '../lib/game/packets';
import { liveStreak } from '../lib/game/streak';
import { loadAlbum, loadStreak } from './useDailyPacket';

export interface BackAgain {
  /** They have opened a packet, some day or other. */
  before: boolean;
  /** Today's. */
  opened: boolean;
  /** Days in a row, if it can still be carried on. */
  streak: number;
}

const NEW: BackAgain = { before: false, opened: false, streak: 0 };

export function useBackAgain(): BackAgain {
  const [back, setBack] = useState(NEW);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const today = packetToday();
      Promise.all([loadAlbum(), loadStreak()]).then(
        ([album, streak]) => {
          if (!alive) return;
          setBack({
            before: Object.keys(album).length > 0,
            opened: today in album,
            streak: liveStreak(streak, today),
          });
        },
        () => {
          // Somebody we do not know is somebody new.
        },
      );
      return () => {
        alive = false;
      };
    }, []),
  );
  return back;
}
