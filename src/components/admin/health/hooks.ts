// Logic hooks for the catalog-health dashboard — keep the screen thin & the
// behaviour unit-testable.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { supabase } from '../../../lib/supabase';
import {
  getCatalogHealth,
  getRunHistory,
  getCronStatus,
  getComicvineUsageLastHour,
  pingComicvine,
  runDrain,
  retryFailed,
  stopRun,
  snapshotNow,
  reenrichHero,
  setDrainCron,
  rescheduleCron,
  getGeminiSpend,
  getAmbiguousHeroes,
  resolveHeroQid,
  markHeroUnresolved,
  runWikidataResolve,
  runWikidataEnrich,
  getEnrichmentProgress,
  getRecentlyEnriched,
  refreshCatalogMetrics,
  toggleCron,
  type RunHistoryPage,
} from '../../../lib/db/catalogHealth';
import { getPendingStatsCount } from '../../../lib/db/stats';
import { getPendingPortraitCount } from '../../../lib/db/portraits';
import type { LogTone, LogEntry, DomainKey } from './format';

type Flash = (msg: string, tone?: LogTone) => void;

/** On opening the dashboard, top the cached totals up if they are older than this. */
const PASSIVE_MAX_AGE_S = 60 * 60;
/** …but only once the page itself has loaded: the recount is a heavy scan, and
 *  running it alongside the page's own requests is what used to slow them all. */
const PASSIVE_DELAY_MS = 4_000;
/** How often the totals are recounted while a run is in flight. */
const LIVE_RECOUNT_S = 30;

/**
 * Recount the cached totals, then refetch whatever reads them. Every action that
 * changes the catalogue goes through here — invalidating the query alone would
 * just read the same cached numbers back.
 */
export async function recountCatalog(
  queryClient: QueryClient,
  scope: 'counts' | 'catalog' = 'counts',
  maxAgeSeconds?: number,
): Promise<void> {
  if (!(await refreshCatalogMetrics(scope, maxAgeSeconds))) return;
  const keys = ['catalogHealth', 'enrichmentProgress'];
  if (scope === 'catalog') keys.push('sourceCoverage');
  await Promise.all(keys.map((k) => queryClient.invalidateQueries({ queryKey: [k] })));
}

/**
 * All of the dashboard's read queries plus the two data-freshness effects
 * (fast-poll while a run is live, and realtime invalidation on enrichment_runs).
 * Returns the query objects; the screen reads `.data`.
 */
export function useCatalogQueries({
  enabled,
  domain,
  buildSub,
  historyLimit,
  ambiguousLimit,
}: {
  enabled: boolean;
  domain: DomainKey;
  /** The active Build sub-tab (from ?sub) — lets heavy queries gate on the
   *  sub that renders them instead of firing on Build entry. */
  buildSub?: string;
  historyLimit: number;
  ambiguousLimit: number;
}) {
  const queryClient = useQueryClient();
  // Only run/poll a query on the tab(s) that actually render its data — avoids
  // continuous ComicVine pings + DB polling on tabs that never show them. The
  // overall gauge (healthQ) is the one thing every tab needs.
  const onHome = domain === 'command';
  const onBuild = domain === 'pipelines';

  const healthQ = useQuery({
    queryKey: ['catalogHealth'],
    queryFn: getCatalogHealth,
    enabled,
    staleTime: 60_000,
  });
  const runsQ = useQuery({
    queryKey: ['enrichmentRuns', historyLimit],
    queryFn: () => getRunHistory(historyLimit),
    // Overview's live activity feed + Build's run history both read this.
    enabled: enabled && (onBuild || onHome),
    placeholderData: (prev) => prev, // keep history visible while "load more" fetches
    // Poll fast while a run is in flight, slow otherwise.
    refetchInterval: (q) =>
      ((q.state.data as RunHistoryPage | undefined)?.runs ?? []).some((r) => r.status === 'running')
        ? 2500
        : 15_000,
  });
  const cronQ = useQuery({
    queryKey: ['cronStatus'],
    queryFn: getCronStatus,
    enabled: enabled && onBuild,
  });
  const pingQ = useQuery({
    queryKey: ['cvPing'],
    queryFn: pingComicvine,
    enabled: enabled && onBuild,
    refetchInterval: 60_000,
  });
  const usageQ = useQuery({
    queryKey: ['cvUsage'],
    queryFn: getComicvineUsageLastHour,
    enabled: enabled && onBuild,
    refetchInterval: 30_000,
  });
  const spendQ = useQuery({
    queryKey: ['geminiSpend'],
    queryFn: getGeminiSpend,
    // Generate needs it too: it is what stops paid work at the monthly limit.
    enabled: enabled && (onHome || (onBuild && (buildSub === 'spend' || buildSub === 'generate'))),
    staleTime: 5 * 60_000,
  });
  const ambiguousQ = useQuery({
    queryKey: ['ambiguousHeroes', ambiguousLimit],
    queryFn: () => getAmbiguousHeroes(ambiguousLimit),
    enabled: enabled && onBuild,
    placeholderData: (prev) => prev, // keep the list visible while "load more" fetches
    staleTime: 30_000,
  });
  const enrichProgressQ = useQuery({
    queryKey: ['enrichmentProgress'],
    queryFn: getEnrichmentProgress,
    enabled: enabled && (onHome || onBuild),
    staleTime: 30_000,
  });
  const statsPendingQ = useQuery({
    queryKey: ['statsPending'],
    queryFn: getPendingStatsCount,
    enabled: enabled && onBuild,
    staleTime: 30_000,
  });
  const portraitsPendingQ = useQuery({
    queryKey: ['portraitsPending'],
    queryFn: getPendingPortraitCount,
    enabled: enabled && onBuild,
    staleTime: 30_000,
  });
  const recentEnrichedQ = useQuery({
    queryKey: ['recentlyEnriched'],
    queryFn: () => getRecentlyEnriched(24),
    enabled: enabled && onBuild,
    staleTime: 15_000,
  });
  // Bring the totals up to date once per visit, after the page has loaded.
  const healthLoaded = healthQ.isSuccess;
  useEffect(() => {
    if (!enabled || !healthLoaded) return;
    const id = setTimeout(
      () => void recountCatalog(queryClient, 'counts', PASSIVE_MAX_AGE_S),
      PASSIVE_DELAY_MS,
    );
    return () => clearTimeout(id);
  }, [enabled, healthLoaded, queryClient]);

  // While a run is in flight, poll backlog + usage so the live numbers tick down,
  // and count once more when it ends so they settle on the final figure.
  const live = (runsQ.data?.runs ?? []).some((r) => r.status === 'running');
  useEffect(() => {
    if (!live) return;
    const usage = setInterval(
      () => void queryClient.invalidateQueries({ queryKey: ['cvUsage'] }),
      4000,
    );
    const counts = setInterval(
      () => void recountCatalog(queryClient, 'counts', LIVE_RECOUNT_S),
      LIVE_RECOUNT_S * 1000,
    );
    return () => {
      clearInterval(usage);
      clearInterval(counts);
      void recountCatalog(queryClient);
    };
  }, [live, queryClient]);

  // Realtime: any change to enrichment_runs refreshes the runs view instantly.
  // Unique channel name per effect run — reusing a fixed name returns the
  // already-subscribed channel and ".on() after subscribe()" throws (StrictMode
  // double-mount / re-runs).
  useEffect(() => {
    if (!enabled) return;
    const channel = supabase
      .channel(`admin-enrichment-runs-${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'enrichment_runs' }, () => {
        queryClient.invalidateQueries({ queryKey: ['enrichmentRuns'] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [enabled, queryClient]);

  return {
    healthQ,
    runsQ,
    cronQ,
    pingQ,
    usageQ,
    spendQ,
    ambiguousQ,
    enrichProgressQ,
    statsPendingQ,
    portraitsPendingQ,
    recentEnrichedQ,
  };
}

/**
 * Stream run state changes into the activity log. The first batch only primes
 * the seen-map (so existing history doesn't flood the log on mount); after that
 * every transition — started, done, error, stopped — is logged with detail.
 */
export function useRunLogStream(
  runs: RunHistoryPage['runs'] | undefined,
  logEvent: (tone: LogTone, text: string) => void,
) {
  const seen = useRef<Map<number, string>>(new Map());
  const primed = useRef(false);
  useEffect(() => {
    if (!runs) return;
    if (!primed.current) {
      for (const r of runs) seen.current.set(r.id, r.status);
      primed.current = true;
      return;
    }
    for (const r of runs) {
      const prev = seen.current.get(r.id);
      if (prev === r.status) continue;
      seen.current.set(r.id, r.status);
      const took = r.duration_ms != null ? ` in ${(r.duration_ms / 1000).toFixed(1)}s` : '';
      if (r.status === 'running' && prev == null) {
        logEvent('pending', `Run #${r.id} started · ${r.triggered_by}`);
      } else if (r.status === 'done') {
        logEvent(
          'success',
          `Run #${r.id} finished · ${r.done} enriched${r.failed ? `, ${r.failed} failed` : ''}${
            r.retry ? `, ${r.retry} retry` : ''
          }${took}`,
        );
      } else if (r.status === 'error') {
        logEvent(
          'error',
          `Run #${r.id} errored${r.done ? ` after ${r.done} enriched` : ''}${took}`,
        );
      } else if (r.status === 'stopped') {
        logEvent('info', `Run #${r.id} stopped · ${r.done} enriched${took}`);
      }
    }
  }, [runs, logEvent]);
}

/**
 * Session activity log + a transient toast. `flash` shows the toast AND records
 * it permanently in the log; `logEvent` records without a toast.
 */
export function useActivityLog() {
  const seq = useRef(0);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const logEvent = useCallback((tone: LogTone, text: string) => {
    setLog((prev) => [{ id: ++seq.current, at: Date.now(), tone, text }, ...prev].slice(0, 80));
  }, []);

  const flash = useCallback(
    (msg: string, tone: LogTone = 'info') => {
      setToast(msg);
      setTimeout(() => setToast(null), 4000);
      logEvent(tone, msg);
    },
    [logEvent],
  );

  const clearLog = useCallback(() => setLog([]), []);

  return { log, toast, flash, logEvent, clearLog };
}

// This screen's React Query keys — refreshed together, not the whole app cache.
const REFRESH_KEYS = [
  'catalogHealth',
  'coverageGaps',
  'enrichmentRuns',
  'cronStatus',
  'cvPing',
  'cvUsage',
  'distributions',
  'healthSnapshots',
  'geminiSpend',
  'ambiguousHeroes',
  'enrichmentProgress',
  'recentlyEnriched',
  'unbrandedCount',
];

/**
 * Admin mutations (drain / retry / stop / snapshot / re-enrich / cron) plus a
 * scoped manual refresh. Each action drives a single `busy` key and reports via
 * `flash`; callers wire the result into buttons.
 */
export function useCatalogActions({
  batchSize,
  cronOn,
  flash,
}: {
  batchSize: number;
  cronOn: boolean;
  flash: Flash;
}) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRunDrain = async () => {
    setBusy('drain');
    try {
      await runDrain(batchSize);
      flash(`Batch of ${batchSize} queued — watch it run below.`, 'pending');
      setTimeout(() => queryClient.invalidateQueries({ queryKey: ['enrichmentRuns'] }), 2000);
    } catch (e) {
      flash(`Drain failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const onRetryFailed = async () => {
    setBusy('retry');
    try {
      const n = await retryFailed();
      flash(`${n.toLocaleString()} failed hero${n === 1 ? '' : 'es'} requeued.`, 'success');
      void recountCatalog(queryClient);
    } catch (e) {
      flash(`Retry failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const onStop = async (runId: number) => {
    setBusy('stop');
    try {
      const ok = await stopRun(runId);
      flash(
        ok ? `Stopping run #${runId} after the current hero…` : 'Run already finished.',
        'info',
      );
      queryClient.invalidateQueries({ queryKey: ['enrichmentRuns'] });
    } catch (e) {
      flash(`Stop failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const onSnapshot = async () => {
    setBusy('snapshot');
    try {
      await snapshotNow();
      flash('Snapshot captured.', 'success');
      queryClient.invalidateQueries({ queryKey: ['healthSnapshots'] });
    } catch (e) {
      flash(`Snapshot failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const onReenrich = async (id: string, name: string) => {
    setBusy(`reenrich-${id}`);
    try {
      await reenrichHero(id);
      flash(`Re-fetching ${name} from ComicVine…`, 'pending');
      setTimeout(() => queryClient.invalidateQueries({ queryKey: ['adminHeroSearch'] }), 5000);
    } catch (e) {
      flash(`Re-fetch failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const onRunResolve = async () => {
    setBusy('resolve');
    try {
      await runWikidataResolve(15);
      flash('Wikidata resolve batch queued — watch it run below.', 'pending');
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['enrichmentRuns'] });
        queryClient.invalidateQueries({ queryKey: ['ambiguousHeroes'] });
        void recountCatalog(queryClient);
      }, 4000);
    } catch (e) {
      flash(`Resolve failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const onRunEnrich = async () => {
    setBusy('enrich');
    try {
      await runWikidataEnrich(10);
      flash('Wikidata enrich batch queued — watch it run below.', 'pending');
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['enrichmentRuns'] });
        void recountCatalog(queryClient);
      }, 4000);
    } catch (e) {
      flash(`Enrich failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const onResolveQid = async (id: string, qid: string, name: string) => {
    setBusy(`resolveqid-${id}`);
    try {
      await resolveHeroQid(id, qid);
      flash(`Set ${name} → ${qid}`, 'success');
      queryClient.invalidateQueries({ queryKey: ['ambiguousHeroes'] });
      void recountCatalog(queryClient);
    } catch (e) {
      flash(`Set QID failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  // "None of these" — drop a hero out of the ambiguous queue as unresolved.
  const onMarkUnresolved = async (id: string, name: string) => {
    setBusy(`resolveqid-${id}`);
    try {
      await markHeroUnresolved(id);
      flash(`Marked ${name} unresolved.`, 'info');
      queryClient.invalidateQueries({ queryKey: ['ambiguousHeroes'] });
      void recountCatalog(queryClient);
    } catch (e) {
      flash(`Update failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  // Accept the top candidate for every hero whose best score clears the bar.
  const onBulkAccept = async (
    heroes: { id: string; candidates: { qid: string; score: number }[] }[],
    threshold: number,
  ) => {
    const picks = heroes
      .map((h) => ({ id: h.id, top: [...h.candidates].sort((a, b) => b.score - a.score)[0] }))
      .filter(
        (p): p is { id: string; top: { qid: string; score: number } } =>
          !!p.top && p.top.score >= threshold,
      );
    if (picks.length === 0) {
      flash(`No matches at or above ${threshold.toFixed(2)}.`, 'info');
      return;
    }
    setBusy('bulk-accept');
    let ok = 0;
    try {
      for (const p of picks) {
        try {
          await resolveHeroQid(p.id, p.top.qid);
          ok++;
        } catch {
          /* skip, continue */
        }
      }
      flash(`Accepted ${ok} confident match${ok === 1 ? '' : 'es'}.`, 'success');
      queryClient.invalidateQueries({ queryKey: ['ambiguousHeroes'] });
      void recountCatalog(queryClient);
    } finally {
      setBusy(null);
    }
  };

  const onToggleAnyCron = async (jobname: string, enabled: boolean) => {
    setBusy(`cron-${jobname}`);
    try {
      const state = await toggleCron(jobname, enabled);
      flash(`Cron "${jobname}" ${state}.`, 'success');
      queryClient.invalidateQueries({ queryKey: ['cronStatus'] });
    } catch (e) {
      flash(`Cron toggle failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const onRescheduleCron = async (jobname: string, schedule: string, limit: number | null) => {
    setBusy(`cron-${jobname}`);
    try {
      await rescheduleCron(jobname, schedule, limit);
      flash(`Cron "${jobname}" updated.`, 'success');
      queryClient.invalidateQueries({ queryKey: ['cronStatus'] });
    } catch (e) {
      flash(`Cron update failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const onToggleCron = async () => {
    setBusy('cron');
    try {
      const state = await setDrainCron(!cronOn);
      flash(`Auto-drain cron ${state}.`, 'success');
      queryClient.invalidateQueries({ queryKey: ['cronStatus'] });
    } catch (e) {
      flash(`Cron toggle failed: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  // Refetch this screen's queries (not the whole app cache) and keep the spinner
  // up until they settle, with a small minimum so the gesture registers. Returns
  // the promise so callers (the mobile pull-to-refresh) can await REAL
  // completion — the pull indicator holds until the data lands, not just a frame.
  const onRefresh = (): Promise<void> => {
    if (refreshing) return Promise.resolve();
    setRefreshing(true);
    const started = Date.now();
    // The recount can take several seconds, so the spinner does not wait for it;
    // its totals land when they are ready.
    void recountCatalog(queryClient, 'catalog');
    return Promise.all(REFRESH_KEYS.map((k) => queryClient.invalidateQueries({ queryKey: [k] })))
      .catch(() => undefined)
      .then(
        () =>
          new Promise<void>((resolve) =>
            setTimeout(resolve, Math.max(0, 450 - (Date.now() - started))),
          ),
      )
      .finally(() => setRefreshing(false));
  };

  return {
    busy,
    refreshing,
    onRunDrain,
    onRetryFailed,
    onStop,
    onSnapshot,
    onReenrich,
    onResolveQid,
    onMarkUnresolved,
    onBulkAccept,
    onRunResolve,
    onRunEnrich,
    onToggleCron,
    onToggleAnyCron,
    onRescheduleCron,
    onRefresh,
  };
}
