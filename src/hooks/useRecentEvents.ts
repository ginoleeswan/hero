// What happened at the last few of the events, the newest first, each with what it is remembered
// for. The list of all of them does not say, so it is asked of each of these, and not before
// somebody is about to see it.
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

/** Those there have been in the last year, the newest first. */
export function lately(events: readonly EventIndexEntry[], today: string, most: number) {
  const since = (e: EventIndexEntry) => Date.parse(today) - Date.parse(e.statedTo ?? '');
  return events
    .filter((e) => since(e) >= 0 && since(e) <= A_YEAR)
    .sort((a, b) => since(a) - since(b))
    .slice(0, most);
}

/** The last time it was held that there is a story about: what happened, or who it was about. */
export function told(editions: readonly EventEditionSummary[], today: string) {
  const [last] = editions
    .filter((e) => {
      const since = Date.parse(today) - Date.parse(e.statedTo ?? '');
      return since >= 0 && since <= A_YEAR && !!(e.recap || e.faces.length > 0);
    })
    .sort((a, b) => (b.statedTo ?? '').localeCompare(a.statedTo ?? ''));
  return last ?? null;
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
  recent.sort((a, b) => (b.edition.statedTo ?? '').localeCompare(a.edition.statedTo ?? ''));
  return { recent, loading: answers.some((a) => a.isLoading) || !on };
}
