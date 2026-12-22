// The heroes on your profile cover, and where you have put them. All of it is on
// the device: the stickers come from the album, so it works signed out.
import { useCallback, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { stickersIn } from '../lib/game/album';
import { heroForDate, loadPackets, packetToday, type PacketHero } from '../lib/game/packets';
import type { Finish } from '../lib/game/packetRules';
import { parsePlacements, place, type Placements } from '../lib/profile/cover';
import { loadAlbum } from './useDailyPacket';

const COVER_KEY = 'cover_v1';

export interface CoverSticker {
  id: string;
  name: string;
  finish: Finish;
}

export interface Cover {
  /** Newest first. */
  stickers: CoverSticker[];
  /** Every sticker in the album, including any there is no room for here. */
  total: number;
  placed: Placements;
  /** Today's packet, and whether it is still sealed. */
  today: PacketHero | null;
  sealed: boolean;
}

export function useCoverStickers() {
  const [cover, setCover] = useState<Cover | null>(null);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void Promise.all([
        loadPackets().catch(() => null),
        loadAlbum(),
        AsyncStorage.getItem(COVER_KEY).catch(() => null),
      ]).then(([packets, album, raw]) => {
        if (!alive) return;
        const today = packetToday();
        const seen = new Set<string>();
        const stickers: CoverSticker[] = [];
        for (const date of Object.keys(album).sort().reverse()) {
          const { heroId, finish } = album[date];
          const hero = packets && heroForDate(packets, date);
          if (!finish || !hero || hero.id !== heroId || seen.has(heroId)) continue;
          seen.add(heroId);
          stickers.push({ id: hero.id, name: hero.name, finish });
        }
        setCover({
          stickers,
          total: stickersIn(album),
          placed: parsePlacements(raw),
          today: packets && heroForDate(packets, today),
          sealed: !album[today],
        });
      });
      return () => {
        alive = false;
      };
    }, []),
  );

  const save = useCallback((next: (placed: Placements) => Placements) => {
    setCover((was) => {
      if (!was) return was;
      const placed = next(was.placed);
      void AsyncStorage.setItem(COVER_KEY, JSON.stringify(placed)).catch(() => {});
      return { ...was, placed };
    });
  }, []);

  return {
    cover,
    move: useCallback(
      (id: string, at: { x: number; y: number }) => save((placed) => place(placed, id, at)),
      [save],
    ),
    tidy: useCallback(() => save(() => ({})), [save]),
  };
}
