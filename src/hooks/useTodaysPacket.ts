// Today's packet for the places that point at the game: which stickers are on
// it, and whether this player has already opened it.
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import type { AlbumEntry } from '../lib/game/album';
import { heroForDate, loadPackets, packetToday, type PacketHero } from '../lib/game/packets';
import { loadAlbum } from './useDailyPacket';

/** The page it sits on loads first. This is decoration until it arrives. */
const WAIT_MS = 900;

export function useTodaysPacket(): { hero: PacketHero | null; entry: AlbumEntry | null } {
  const [packet, setPacket] = useState<{ hero: PacketHero | null; entry: AlbumEntry | null }>({
    hero: null,
    entry: null,
  });
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const id = setTimeout(() => {
        const today = packetToday();
        Promise.all([loadPackets(), loadAlbum()]).then(
          ([data, album]) => {
            if (alive) setPacket({ hero: heroForDate(data, today), entry: album[today] ?? null });
          },
          () => {
            // The bare packet still says what it is and still opens the game.
          },
        );
      }, WAIT_MS);
      return () => {
        alive = false;
        clearTimeout(id);
      };
    }, []),
  );
  return packet;
}
