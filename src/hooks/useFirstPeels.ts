// Today's packet, for anywhere that lets you start on it without going to the game: which
// stickers are off, and taking one off. It is the same game, so whatever is peeled here is
// peeled there, and it is looked at again on the way back.
import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { track } from '../lib/analytics';
import { loadMoves, saveMoves } from '../lib/game/packetRecord';
import { play, replay, START, stickersLeft, type Move } from '../lib/game/packetRules';
import { packetToday, type ClueKind, type PacketHero } from '../lib/game/packets';

export function useFirstPeels(hero: PacketHero | null) {
  const [today] = useState(() => packetToday());
  /** Null until the device has been asked. */
  const [moves, setMoves] = useState<Move[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      let here = true;
      void loadMoves(today).then((saved) => here && setMoves(saved));
      return () => {
        here = false;
      };
    }, [today]),
  );
  const state = useMemo(() => (hero && moves ? replay(moves, hero.name) : START), [hero, moves]);
  const peel = useCallback(
    (kind: ClueKind) => {
      if (!hero || !moves) return;
      const move: Move = { type: 'peel', kind };
      const next = play(state, move, hero.name);
      if (next === state) return;
      const all = [...moves, move];
      setMoves(all);
      void saveMoves(today, all, next.status);
      track('daily_peel', { clue: kind, left: stickersLeft(next) });
    },
    [hero, moves, state, today],
  );
  return { off: state.off, ready: hero !== null && moves !== null, peel };
}
