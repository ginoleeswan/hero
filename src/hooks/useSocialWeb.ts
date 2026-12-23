// Going from one person's web into the next: who it is about, who is being looked at with them,
// and the way back. The address goes with it, but it is all the same screen, since the people
// who are in both webs walk from where they were to where they are.
import { useCallback, useEffect, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import type { TrailStop } from '../components/character/UniverseTrail';
import { getHeroNeighborhood } from '../lib/db/heroes/neighborhood';

/** Enough of them for a few lots. */
const PEOPLE = 40;
const TRAIL = 8;
const FRESH = 5 * 60 * 1000;

const webQuery = (heroId: string) => ({
  queryKey: ['neighborhood', heroId, PEOPLE],
  queryFn: () => getHeroNeighborhood(heroId, PEOPLE),
  staleTime: FRESH,
});

export function useSocialWeb(id: string) {
  const router = useRouter();
  const client = useQueryClient();
  const [subject, setSubject] = useState(id);
  const [looking, setLooking] = useState<{ of: string; at: string | null } | null>(null);
  const [trail, setTrail] = useState<TrailStop[]>([]);
  const { data, isError, refetch } = useQuery({
    ...webQuery(subject),
    // Everybody stays where they are until there is somewhere for them to go.
    placeholderData: keepPreviousData,
  });

  const travel = useCallback(
    (next: string) => {
      if (next === subject) return;
      const leaving = data?.nodes.find((n) => n.id === subject)?.name;
      if (leaving) {
        setTrail((t) => {
          const back = t.findIndex((s) => s.id === next);
          return back >= 0
            ? t.slice(0, back)
            : [...t, { id: subject, name: leaving }].slice(-TRAIL);
        });
      }
      setSubject(next);
      router.setParams({ id: next });
    },
    [subject, data, router],
  );

  useEffect(() => {
    // Somebody can come here again from a link, for somebody else, without travelling.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (id && id !== subject) setSubject(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // What is there while the next one is on its way is still the last one's, and the two of
  // them stay where they are until one of them has somewhere to go.
  const drawn = data?.nodes.find((n) => n.is_subject)?.id ?? subject;
  const focus = looking?.of === drawn ? looking.at : null;

  /** Their web is on its way before anybody has said they are going into it. */
  const look = useCallback(
    (at: string | null) => {
      setLooking({ of: drawn, at });
      if (at) void client.prefetchQuery(webQuery(at));
    },
    [client, drawn],
  );

  return { subject, drawn, data, isError, refetch, focus, look, trail, travel };
}
