// Going from one character to the next through who they know. It starts with somebody, and
// every step is remembered, so there is always a way back.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getHeroNeighborhood } from '../lib/db/heroes';
import {
  circleFrom,
  circleOf,
  loadCircles,
  noteFrom,
  noteOn,
  type Circle,
  type CircleData,
  type Person,
} from '../lib/landing/circles';

export interface Wander {
  who: Person;
  /** Who they were reached from. */
  from: Person | null;
  /** Null until it is known who is around them. */
  circle: Circle | null;
  /** What somebody wrote about the two of them. */
  note: string | null;
  failed: boolean;
  /** Everybody whose circle came with the page. Null until it has. */
  data: CircleData | null;
  start: (who: Person) => void;
  step: (who: Person) => void;
  back: () => void;
  retry: () => void;
}

export function useCircle(first: Person, enabled: boolean): Wander {
  const [data, setData] = useState<CircleData | null>(null);
  const [tried, setTried] = useState(0);
  const [broken, setBroken] = useState(false);
  const [path, setPath] = useState<Person[]>([]);
  const who = path[path.length - 1] ?? first;
  const from = path[path.length - 2] ?? null;

  useEffect(() => {
    if (!enabled) return;
    let here = true;
    loadCircles().then(
      (all) => here && setData(all),
      () => here && setBroken(true),
    );
    return () => {
      here = false;
    };
  }, [enabled, tried]);

  const known = useMemo(() => (data ? circleOf(data, who.id) : null), [data, who.id]);
  // Only for somebody who did not come with the page: it takes a second or two.
  const live = useQuery({
    queryKey: ['landingCircle', who.id],
    enabled: enabled && !!data && !known,
    staleTime: Infinity,
    retry: 1,
    queryFn: () => getHeroNeighborhood(who.id),
  });
  const circle = useMemo(
    () => known ?? (live.data ? (circleFrom(who.id, live.data) ?? { who, groups: [] }) : null),
    [known, live.data, who],
  );
  const note =
    from &&
    ((data && noteOn(data, from.id, who.id)) ??
      (live.data ? noteFrom(live.data, who.id, from.id) : null));

  const start = useCallback((next: Person) => setPath([next]), []);
  const step = useCallback(
    (next: Person) =>
      setPath((path) => {
        const so = path.length ? path : [first];
        // Straight back to where they came from is one step fewer, not one more.
        return so[so.length - 2]?.id === next.id ? so.slice(0, -1) : [...so, next];
      }),
    [first],
  );
  const back = useCallback(
    () => setPath((path) => (path.length > 1 ? path.slice(0, -1) : path)),
    [],
  );
  const { refetch } = live;
  const retry = useCallback(() => {
    setBroken(false);
    if (data) void refetch();
    else setTried((n) => n + 1);
  }, [data, refetch]);

  return {
    who,
    from,
    circle,
    note,
    failed: broken || live.isError,
    data,
    start,
    step,
    back,
    retry,
  };
}
