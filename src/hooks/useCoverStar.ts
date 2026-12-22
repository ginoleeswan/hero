// The character on the cover of your profile. Signed in it is kept with the account,
// signed out on the device, and somebody who picks one and then signs up keeps it.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@supabase/supabase-js';
import { useQuery } from '@tanstack/react-query';
import { savedStar, saveStar } from '../lib/db/coverStar';
import { getHeroesByIds } from '../lib/db/heroes';
import { benchOf, FAMOUS_STARS, type Star } from '../lib/profile/star';

const KEY = 'cover_star_v1';
/** Trying a few on is one save, not one for each. */
const SAVE_MS = 1200;

export interface CoverStar {
  /** Null for nobody yet. */
  star: Star | null;
  /** Everybody who could take their place with one tap. */
  bench: Star[];
  /** False until it is known who it is, so that nobody is shown by mistake. */
  ready: boolean;
  choose: (star: Star) => void;
}

export function useCoverStar(user: User | null, saved: Star[], loading: boolean): CoverStar {
  const [picked, setPicked] = useState<Star | null>(null);
  /** Undefined until the device has been asked. */
  const [kept, setKept] = useState<string | null | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const waiting = useRef<string | null>(null);

  useEffect(() => {
    let here = true;
    AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((id) => here && setKept(id));
    return () => {
      here = false;
    };
  }, []);

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    const id = waiting.current;
    waiting.current = null;
    // It is on the device either way, so there is nothing to tell anybody.
    if (id) void saveStar(id).catch(() => {});
  }, []);
  // Leaving before the wait is over still counts.
  useEffect(() => flush, [flush]);

  const id = picked?.id ?? savedStar(user) ?? kept ?? null;
  const near = useMemo(
    () => (id ? [picked, ...saved, ...FAMOUS_STARS].find((s) => s?.id === id) : undefined),
    [id, picked, saved],
  );
  const lookup = useQuery({
    queryKey: ['coverStar', id],
    enabled: !!id && !near && !loading,
    staleTime: Infinity,
    queryFn: async (): Promise<Star | null> => (await getHeroesByIds([id as string]))[0] ?? null,
  });
  const found = near ?? lookup.data ?? null;
  // Somebody with a line-up and nobody chosen from it has their latest.
  const star = found ?? (id && !lookup.isFetched ? null : (saved[0] ?? null));
  const ready = kept !== undefined && (!!found || (!loading && (!id || lookup.isFetched)));

  const signedIn = !!user;
  const choose = useCallback(
    (next: Star) => {
      setPicked(next);
      void AsyncStorage.setItem(KEY, next.id).catch(() => {});
      if (!signedIn) return;
      waiting.current = next.id;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_MS);
    },
    [signedIn, flush],
  );

  // Whoever was brought in from a search joins the line-up, and stays while others
  // are tried on.
  const [guest, setGuest] = useState<Star | null>(null);
  const line = useMemo(() => benchOf(saved, null), [saved]);
  if (star && star.id !== guest?.id && !line.some((s) => s.id === star.id)) setGuest(star);
  const bench = useMemo(() => benchOf(saved, guest), [saved, guest]);

  return { star, bench, ready, choose };
}
