// src/hooks/useEventDossier.ts
// Platform-neutral: the native and web event pages share this so neither owns
// the fetching. Per the repo convention for .web/.native view pairs.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  getEventDossier,
  getEventIndex,
  type EventDossier,
  type EventIndex,
} from '../lib/db/events.dossier';

/** Days between two ISO dates, inclusive of both ends. Null when either is
 *  missing or unparseable, so the caller shows nothing rather than "NaN days". */
export function windowLengthDays(from: string | null, to: string | null): number | null {
  if (!from || !to) return null;
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return null;
  return Math.round((b - a) / 86_400_000) + 1;
}

/** "23–26 July 2026", or "23 July 2026" for a single day. */
export function formatWindow(from: string | null, to: string | null): string | null {
  if (!from) return null;
  const a = new Date(`${from}T00:00:00Z`);
  if (Number.isNaN(a.getTime())) return null;
  const month = a.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
  const year = a.getUTCFullYear();
  if (!to || to === from) return `${a.getUTCDate()} ${month} ${year}`;
  const b = new Date(`${to}T00:00:00Z`);
  if (Number.isNaN(b.getTime())) return `${a.getUTCDate()} ${month} ${year}`;
  const bMonth = b.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
  if (bMonth === month && b.getUTCFullYear() === year) {
    return `${a.getUTCDate()}–${b.getUTCDate()} ${month} ${year}`;
  }
  // Over New Year it is two years, as every winter Comiket is.
  const [starts, ends] =
    b.getUTCFullYear() === year ? ['', year] : [` ${year}`, b.getUTCFullYear()];
  return `${a.getUTCDate()} ${month}${starts} – ${b.getUTCDate()} ${bMonth} ${ends}`;
}

/**
 * When one of them was, as far as anybody knows. Where the organiser has not said, all there is
 * to go on is when it was read about, and that starts before it does and goes on after: it had
 * San Diego Comic-Con down for thirteen days in 2018. The month is the most that is true.
 */
export function whenItWas({
  statedFrom,
  statedTo,
  statedPublished,
}: {
  statedFrom: string | null;
  statedTo: string | null;
  statedPublished: boolean;
}): string | null {
  if (statedPublished || !statedFrom) return formatWindow(statedFrom, statedTo);
  const [a, b] = [statedFrom, statedTo ?? statedFrom].map((d) => Date.parse(`${d}T00:00:00Z`));
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return new Date((a + b) / 2).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }); // prettier-ignore
}

export interface UseEventDossier {
  dossier: EventDossier | null;
  loading: boolean;
  /** Resolved and definitely absent — an unknown, disabled or unapproved slug. */
  notFound: boolean;
  /** The fetch failed. Distinct from `notFound`: the event may well exist. */
  failed: boolean;
  /** Re-run the fetch. Paired with `failed`. */
  retry: () => void;
  windowLabel: string | null;
  windowDays: number | null;
}

export function useEventDossier(slug: string | undefined): UseEventDossier {
  const { data, isLoading, isError, isSuccess, refetch } = useQuery({
    queryKey: ['event-dossier', slug],
    queryFn: () => getEventDossier(slug as string),
    enabled: !!slug,
    // An event page is history the moment the window closes; it does not need
    // to be refetched aggressively.
    staleTime: 5 * 60_000,
  });

  return useMemo(() => {
    const dossier = data ?? null;
    return {
      dossier,
      loading: isLoading,
      // Gated on isSuccess, not merely "finished with nothing". Before
      // getEventDossier threw, a failed fetch also produced an empty result, so
      // this was true for outages too and the screen's error branch could never
      // render — every failure claimed the event had no page.
      notFound: isSuccess && !!slug && !dossier,
      failed: isError,
      retry: () => void refetch(),
      // The STATED window, not the detected one: the masthead is telling a
      // reader when the event was, and where the organiser published dates those
      // are the dates. The curve still shades what was detected.
      windowLabel: dossier ? formatWindow(dossier.event.statedFrom, dossier.event.statedTo) : null,
      windowDays: dossier
        ? windowLengthDays(dossier.event.statedFrom, dossier.event.statedTo)
        : null,
    };
  }, [data, isLoading, isError, isSuccess, refetch, slug]);
}

/** Every event that has a page, newest first. */
export function useEventIndex(): { index: EventIndex | null; loading: boolean } {
  const { data, isLoading } = useQuery({
    queryKey: ['event-index'],
    queryFn: getEventIndex,
    staleTime: 5 * 60_000,
  });
  return { index: data ?? null, loading: isLoading };
}
