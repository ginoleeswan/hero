// What happened at the last few of the events: the biggest of the ones there have been in the last
// year, each with what it is remembered for. The list of all of them does not say, so it is asked
// of each of these, and not before somebody is about to see it.
import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import type { EventIndexEntry } from '../lib/db/events.dossier';
import { getEventHub, type EventEditionSummary } from '../lib/db/events.editions';

export interface RecentEvent {
  slug: string;
  headline: string;
  accent: string | null;
  edition: EventEditionSummary;
}

const A_YEAR = 366 * 86_400_000;

/** Those of them it is worth asking about, the most read about first. */
export function lately(events: readonly EventIndexEntry[], today: string, most: number) {
  const since = (e: EventIndexEntry) => Date.parse(today) - Date.parse(e.statedTo ?? '');
  return events
    .filter((e) => since(e) >= 0 && since(e) <= A_YEAR)
    .sort((a, b) => (b.peak ?? 0) - (a.peak ?? 0))
    .slice(0, most);
}

/** The edition of it that was then, where there is something to say about it. */
export function told(editions: readonly EventEditionSummary[], today: string) {
  const [last] = editions
    .filter((e) => e.statedTo !== null && e.statedTo <= today)
    .sort((a, b) => (b.statedTo ?? '').localeCompare(a.statedTo ?? ''));
  return last && (last.recap || last.announcements + last.movers > 0) ? last : null;
}

export function useRecentEvents(
  events: readonly EventIndexEntry[],
  today: string,
  { most, on }: { most: number; on: boolean },
): { recent: RecentEvent[]; loading: boolean } {
  const asked = useMemo(() => lately(events, today, most), [events, today, most]);
  const answers = useQueries({
    queries: asked.map((e) => ({
      queryKey: ['event-hub', e.slug],
      queryFn: () => getEventHub(e.slug),
      enabled: on,
      staleTime: 5 * 60_000,
    })),
  });
  const recent = asked.flatMap((e, i) => {
    const edition = told(answers[i].data?.editions ?? [], today);
    return edition ? [{ slug: e.slug, headline: e.headline, accent: e.accent, edition }] : [];
  });
  return { recent, loading: answers.some((a) => a.isLoading) || !on };
}
