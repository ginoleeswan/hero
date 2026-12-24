// Going from one person to the next through a family: whose it is, who is in it, and the way
// back. Whoever is there stays there until the next one's family has come.
import { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { TrailStop } from '../components/character/UniverseTrail';
import { getKinOf } from '../lib/db/heroes';
import type { HeadShape } from '../lib/family/kinshipGender';
import type { FamilyMember } from '../lib/family/types';

export interface Walker {
  id: string;
  name: string;
  avatar_url: string | null;
  portrait_url: string | null;
  /** Which featureless head is theirs, where nobody has drawn them. */
  shape: HeadShape;
}

const kinQuery = (id: string) => ({
  queryKey: ['heroes', 'kin', id],
  queryFn: () => getKinOf(id),
  staleTime: 30 * 60 * 1000,
});

/** Somebody's own family, fetched as soon as it looks like it will be wanted. */
export function useKin(id: string | null) {
  const { data, isError } = useQuery({ ...kinQuery(id ?? ''), enabled: !!id });
  return { family: data ?? null, lost: isError };
}

export function useFamilyWalk(start: Walker, family: FamilyMember[]) {
  const client = useQueryClient();
  const [at, setAt] = useState(start);
  const [trail, setTrail] = useState<Walker[]>([]);
  const [here, setHere] = useState({ who: start, members: family });
  const home = at.id === start.id;
  const { data, isError } = useQuery({ ...kinQuery(at.id), enabled: !home });
  if (at.id !== here.who.id && (home || data)) {
    setHere({ who: home ? start : at, members: home ? family : (data ?? []) });
    // Back to somebody they have already been to is back, and not further on.
    const back = trail.findIndex((t) => t.id === at.id);
    setTrail(back >= 0 ? trail.slice(0, back) : [...trail, here.who]);
  }

  /** Their family is on its way before anybody has let go. */
  const near = useCallback(
    (id: string) => {
      if (id !== start.id) void client.prefetchQuery(kinQuery(id));
    },
    [client, start.id],
  );
  const walk = useCallback(
    (next: Walker) => {
      // Again, if it did not come the last time.
      if (next.id === at.id && isError) void client.refetchQueries({ queryKey: ['heroes', 'kin', next.id] }); // prettier-ignore
      setAt(next);
    },
    [at.id, isError, client],
  );

  return {
    ...here,
    trail: trail as TrailStop[],
    back: (i: number) => walk(trail[i]),
    /** Whoever is being gone to, for as long as it takes. */
    coming: at.id === here.who.id ? null : { id: at.id, name: at.name, lost: isError },
    near,
    walk,
  };
}
