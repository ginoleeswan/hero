import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getTeamFaces, type TeamFaces } from '../lib/db/teams';

const NONE: TeamFaces[] = [];

/** Who else is in the teams somebody is in, for the ones of them that have a page. */
export function useTeamFaces(
  names: string[],
  resolveTeamId: (name: string) => string | undefined,
): TeamFaces[] {
  const ids = useMemo(
    () => [...new Set(names.flatMap((n) => resolveTeamId(n) ?? []))].sort(),
    [names, resolveTeamId],
  );
  const { data } = useQuery({
    queryKey: ['teamFaces', ids],
    enabled: ids.length > 0,
    queryFn: () => getTeamFaces(ids),
    staleTime: 60 * 60 * 1000,
  });
  return data ?? NONE;
}
