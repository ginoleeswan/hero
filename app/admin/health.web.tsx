import { useEffect, useMemo, useState, useCallback, useSyncExternalStore } from 'react';
import { View, Animated, StyleSheet, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useUrlTabState } from '../../src/hooks/useUrlTabState';
import { useCommandAlerts } from '../../src/contexts/CommandAlertsContext';
import { usePullToRefresh } from '../../src/hooks/usePullToRefresh';
import { PullToRefreshIndicator } from '../../src/components/admin/health/PullToRefreshIndicator';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../src/hooks/useAuth';
import { useIsAdmin } from '../../src/lib/query/heroDetailQueries';
import { useScreenChrome } from '../../src/hooks/useScreenChrome';
import { readCachedAdminFlag, writeCachedAdminFlag } from '../../src/hooks/useCachedAdminFlag';
import { LogoLoader } from '../../src/components/ui/LogoLoader';
import { COLORS, SURFACE } from '../../src/constants/colors';
import {
  DRAIN_CRON,
  CV_HOURLY_CAP,
  pct,
  METRICS,
  buildAlerts,
  actionableBacklog,
  backlogEtaLabel,
  type DomainKey,
} from '../../src/components/admin/health/format';
import { CommandShell } from '../../src/components/admin/health/CommandShell';
import { VitalsBar } from '../../src/components/admin/health/VitalsBar';
import { type Alert } from '../../src/components/admin/health/AlertStack';
import { CommandHome } from '../../src/components/admin/health/domains/CommandHome';
import { CatalogLane } from '../../src/components/admin/health/domains/CatalogLane';
import { PipelinesDomain } from '../../src/components/admin/health/domains/PipelinesDomain';
import { BuildBoard } from '../../src/components/admin/health/BuildBoard';
import { refreshFameScores } from '../../src/lib/db/build';
import { countUnbrandedHeroes, type CoverageMetric } from '../../src/lib/db/catalogHealth';
import type { VisitorGroup } from '../../src/lib/db/audience';
import { InboxLane } from '../../src/components/admin/health/domains/InboxLane';
import { AudienceLane } from '../../src/components/admin/health/domains/AudienceLane';
import { PublishLane } from '../../src/components/admin/health/domains/PublishLane';
import { fetchReportsQueue } from '../../src/lib/db/reports';
import { getReviewQueue } from '../../src/lib/db/contributions';
import { fetchTrafficOverview } from '../../src/lib/db/traffic';
import { fetchCommunityOverview } from '../../src/lib/db/community';
import { SkeletonProvider } from '../../src/components/ui/SkeletonProvider';
import { toLoad } from '../../src/components/admin/health/ui';
import {
  recountCatalog,
  useActivityLog,
  useCatalogActions,
  useCatalogQueries,
  useRunLogStream,
} from '../../src/components/admin/health/hooks';

const noSubscription = () => () => {};

/** The Catalog queue's filters, which mean nothing in another lane. */
const NO_FILTERS = { metric: undefined, pub: undefined, who: undefined };

export default function AdminHealthScreen() {
  // Full-ink command centre: canvas and chrome both ink, declared together so the
  // top band fuses with the floating nav. (Retires the old #10242e one-off.)
  useScreenChrome({ top: SURFACE.ink, canvas: SURFACE.ink });
  const router = useRouter();
  const { width: winW } = useWindowDimensions();
  const narrow = winW < 760;
  const { user, loading: authLoading } = useAuth();

  // Tab persisted to ?tab so a refresh restores it (was always snapping back
  // to Overview). setDomain also clears the lane's ?sub so a stale sub-tab from
  // the previous lane doesn't carry over.
  const [domain] = useUrlTabState<DomainKey>('tab', 'command', [
    'command',
    'catalog',
    'pipelines',
    'inbox',
    'audience',
    'publish',
  ] as const);
  const setDomain = useCallback(
    (d: DomainKey) => {
      router.setParams({ tab: d, sub: undefined, ...NO_FILTERS } as Record<
        string,
        string | undefined
      >);
    },
    [router],
  );
  // Cross-lane deep jump — lands on a specific sub-tab (e.g. Acquisition →
  // "Build ad links" → Publish › Promote, and back for results). It is only ever
  // a URL: kept as state it re-applied itself every time the lane was reopened.
  const jumpTo = useCallback(
    (d: DomainKey, sub: string, filters: { metric?: CoverageMetric; who?: VisitorGroup } = {}) => {
      router.setParams({ tab: d, sub, ...NO_FILTERS, ...filters } as Record<
        string,
        string | undefined
      >);
    },
    [router],
  );
  // The active Build sub-tab from the URL, so heavy Build queries can gate on it.
  const rawSub = useLocalSearchParams().sub;
  const buildSub = typeof rawSub === 'string' ? rawSub : undefined;
  const [batchSize, setBatchSize] = useState(25);
  const [historyLimit, setHistoryLimit] = useState(30);
  const [ambiguousLimit, setAmbiguousLimit] = useState(25);
  // The live foreground Build board's working set. Lifted here so the top-strip
  // Stop can halt it too — a true universal kill switch across server + client runs.
  const [buildIds, setBuildIds] = useState<string[] | null>(null);
  // Admin gate — reuse the shared useIsAdmin query so it can't collide with the
  // character pages on the ['profile', id] cache key (both store a boolean).
  const adminQ = useIsAdmin(user?.id);
  const gateResolved = !authLoading && (!user || adminQ.isSuccess || adminQ.isError);
  const isAdmin = adminQ.data === true;
  // Returning admins start data queries IMMEDIATELY: the cached flag skips the
  // two serial round-trips (session load -> admin check) that used to gate
  // every fetch. Safe to be optimistic — the admin RPCs re-verify server-side
  // (SECURITY DEFINER + is_admin), so a stale flag just yields empty results
  // before the redirect fires.
  const [cachedAdmin] = useState(readCachedAdminFlag);
  const canQuery = (gateResolved && isAdmin) || cachedAdmin;
  // The console itself can show on the same terms, instead of a logo that waits
  // for both round-trips. False in the pre-rendered HTML and on the hydrating
  // render, which has to match it.
  const cachedAdminPaint = useSyncExternalStore(noSubscription, readCachedAdminFlag, () => false);
  const showConsole = gateResolved ? isAdmin : cachedAdminPaint;
  useEffect(() => {
    if (adminQ.isSuccess) writeCachedAdminFlag(isAdmin);
  }, [adminQ.isSuccess, isAdmin]);
  const unbrandedQ = useQuery({
    queryKey: ['unbrandedCount'],
    queryFn: countUnbrandedHeroes,
    enabled: canQuery,
  });
  const openReportsQ = useQuery({
    queryKey: ['reportsQueue', 'open'],
    queryFn: () => fetchReportsQueue('open'),
    enabled: canQuery,
  });
  useEffect(() => {
    if (gateResolved && !isAdmin) router.replace('/explore');
  }, [gateResolved, isAdmin, router]);

  // Review-queue count for the Inbox rail badge (shares the lane's cache key).
  const reviewQ = useQuery({
    queryKey: ['reviewQueue'],
    queryFn: () => getReviewQueue(),
    enabled: canQuery,
    staleTime: 30_000,
  });

  // Overview's live pulse — traffic + community, polled for the heartbeat. Share
  // cache keys with AudienceLane (28d default) so switching lanes is instant.
  const onHome = domain === 'command';
  const trafficQ = useQuery({
    queryKey: ['trafficOverview', 28],
    queryFn: () => fetchTrafficOverview(28),
    enabled: canQuery && onHome,
    refetchInterval: 20_000, // the "now" tick
    staleTime: 15_000,
  });
  const communityQ = useQuery({
    queryKey: ['communityOverview'],
    queryFn: fetchCommunityOverview,
    enabled: canQuery && onHome,
    refetchInterval: 30_000,
    staleTime: 20_000,
  });

  const {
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
  } = useCatalogQueries({
    enabled: canQuery,
    domain,
    buildSub,
    historyLimit,
    ambiguousLimit,
  });

  const drainJob = cronQ.data?.find((j) => j.jobname === DRAIN_CRON);
  const cronOn = !!drainJob?.active;
  const { log, flash, logEvent, clearLog } = useActivityLog();
  const queryClient = useQueryClient();
  const {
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
    onToggleAnyCron,
    onRescheduleCron,
    onRefresh,
  } = useCatalogActions({ batchSize, cronOn, flash });

  const h = healthQ.data;
  // Nothing waits for `h`: every page draws its frame at once and each panel
  // reports on its own request.

  // Catalog completeness = mean of the five tracked metric percentages.
  const overall = useMemo(() => {
    if (!h) return null; // no data yet — CommandShell hides the gauge (0% read as a real score)
    if (h.total === 0) return 0;
    const ps = METRICS.map((m) => pct(h.metrics[m.key], h.total));
    return Math.round(ps.reduce((a, b) => a + b, 0) / ps.length);
  }, [h]);

  // One driver animates the bar fills on first paint. (No page-level fade — the
  // shell appears immediately so it never flashes in from the white document body.)
  // useState with a lazy initialiser, not `useRef(new Animated.Value(n)).current`.
  // Two reasons: reading `.current` during render is exactly what the refs rule
  // forbids, and the useRef form constructs a fresh Animated.Value on EVERY
  // render only to throw it away. The lazy initialiser runs once.
  const [anim] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!h) return;
    Animated.timing(anim, { toValue: 1, duration: 900, useNativeDriver: false }).start();
  }, [h, anim]);

  // Run-log streaming (extracted hook).
  useRunLogStream(runsQ.data?.runs, logEvent);

  // Alerts surface problems without hunting. Memoised so the auto-collapse effect
  // can re-fold the mobile banner once they drop back to ≤1.
  const alerts = useMemo<Alert[]>(
    () =>
      buildAlerts({
        cvPing: pingQ.data,
        cvUsage: usageQ.data ?? 0,
        cvFailed: h?.cvStatus.failed ?? 0,
        lastRunStatus: runsQ.data?.runs[0]?.status,
        unbrandedCount: unbrandedQ.data ?? 0,
        openReports: openReportsQ.data?.length ?? 0,
      }),
    [pingQ.data, usageQ.data, h, runsQ.data, unbrandedQ.data, openReportsQ.data],
  );

  // Publish alerts to the global TopBar's bell (mobile has no command band).
  // Cleared on unmount so the bell never lingers off the command center.
  const { setAlerts } = useCommandAlerts();
  useEffect(() => {
    setAlerts(alerts);
    return () => setAlerts([]);
  }, [alerts, setAlerts]);

  // Mobile pull-to-refresh stands in for the (now desktop-only) refresh button.
  const ptr = usePullToRefresh(onRefresh, narrow);

  if (!showConsole) return <LogoLoader />;

  // ── Live ops derivations (feed the always-on vitals ribbon) ─────────────────
  const cvUsage = usageQ.data ?? 0;
  const inboxCount =
    openReportsQ.data && reviewQ.data ? openReportsQ.data.length + reviewQ.data.length : undefined;
  const cvPctUsed = Math.min(100, Math.round((cvUsage / CV_HOURLY_CAP) * 100));
  const cvColor =
    cvUsage >= CV_HOURLY_CAP * 0.8
      ? COLORS.red
      : cvUsage >= CV_HOURLY_CAP * 0.5
        ? COLORS.yellow
        : COLORS.green;
  const runs = runsQ.data?.runs ?? [];
  const activeRun = runs.find((r) => r.status === 'running');
  // Backlog vitals (pure helpers from Task 1).
  const pendingNow = h?.cvStatus.pending ?? 0;
  const actionable = actionableBacklog(enrichProgressQ.data, h?.cvStatus.failed ?? 0, pendingNow);
  const etaLabel = backlogEtaLabel(runsQ.data?.runs ?? [], actionable);

  // Rail/tab badges from the registry's badge keys.
  const badges: Partial<Record<DomainKey, number>> = {
    catalog: pendingNow,
    inbox: (openReportsQ.data?.length ?? 0) + (reviewQ.data?.length ?? 0),
  };

  const ribbon = (
    <VitalsBar
      narrow={narrow}
      pending={enrichProgressQ.data ? actionable : null}
      etaLabel={etaLabel}
      cvPing={pingQ.data}
      cvUsage={usageQ.data ?? null}
      cvColor={cvColor}
      cvPctUsed={cvPctUsed}
      activeRun={activeRun}
      stopping={busy === 'stop'}
      onStop={onStop}
      buildActive={!!buildIds}
      onStopBuild={() => setBuildIds(null)}
      cronOn={cronQ.data ? cronOn : null}
      drainJob={drainJob}
    />
  );

  return (
    <View style={styles.root}>
      {/* Always mounted while narrow (opacity-driven), so the settle/spring-back
          transition plays instead of the pill vanishing the instant it idles. */}
      {narrow ? (
        <PullToRefreshIndicator
          distance={ptr.distance}
          progress={ptr.progress}
          armed={ptr.armed}
          dragging={ptr.dragging}
          refreshing={ptr.refreshing}
        />
      ) : null}
      <SkeletonProvider>
        <CommandShell
          domain={domain}
          onDomain={setDomain}
          overall={overall}
          badges={badges}
          refreshing={refreshing}
          onRefresh={onRefresh}
          narrow={narrow}
          ribbon={domain === 'pipelines' ? ribbon : null}
          alerts={alerts}
        >
          {domain === 'command' && (
            <CommandHome
              cvFailed={h ? (h.cvStatus.failed ?? 0) : undefined}
              overall={overall}
              spend={spendQ.data}
              progress={enrichProgressQ.data}
              traffic={trafficQ.data ?? null}
              community={communityQ.data ?? null}
              runs={runsQ.data?.runs ?? []}
              narrow={narrow}
              onJump={(m) => jumpTo('catalog', 'coverage', { metric: m })}
              onOpenSpend={() => jumpTo('pipelines', 'spend')}
              onOpenBuild={() => jumpTo('pipelines', 'enrich')}
              onOpenInbox={() => jumpTo('inbox', 'reports')}
              onOpenAudience={() => setDomain('audience')}
              onOpenVisitors={(who) => jumpTo('audience', 'visitors', { who })}
              onOpenActivity={() => jumpTo('audience', 'activity')}
              onSnapshot={onSnapshot}
              snapshotting={busy === 'snapshot'}
              inboxCount={inboxCount}
              failed={{
                catalog: toLoad(healthQ).failed,
                inbox: toLoad(openReportsQ).failed || toLoad(reviewQ).failed,
                progress: toLoad(enrichProgressQ).failed,
                spend: toLoad(spendQ).failed,
                traffic: toLoad(trafficQ).failed || trafficQ.data === null,
                community: toLoad(communityQ).failed || communityQ.data === null,
              }}
              onRetry={onRefresh}
              onRunDrain={onRunDrain}
              draining={busy === 'drain'}
            />
          )}
          {domain === 'catalog' && (
            <CatalogLane
              h={h}
              healthFailed={healthQ.isError}
              onRetryHealth={() => void healthQ.refetch()}
              narrow={narrow}
              anim={anim}
              unbrandedCount={unbrandedQ.data ?? 0}
              busy={busy}
              onReenrich={onReenrich}
              flash={flash}
            />
          )}
          {domain === 'pipelines' && (
            <PipelinesDomain
              data={{
                cvFailed: h ? (h.cvStatus.failed ?? 0) : undefined,
                progress: toLoad(enrichProgressQ),
                ambiguous: toLoad(ambiguousQ),
                ambiguousFetching: ambiguousQ.isFetching,
                statsPending: toLoad(statsPendingQ),
                portraitsPending: toLoad(portraitsPendingQ),
                spend: toLoad(spendQ),
                crons: toLoad(cronQ),
                runs: toLoad(runsQ),
                runsFetching: runsQ.isFetching,
                recentlyEnriched: toLoad(recentEnrichedQ),
                log,
              }}
              actions={{
                onLoadMoreAmbiguous: () => setAmbiguousLimit((l) => l + 25),
                onRunDrain,
                onRetryFailed,
                onToggleAnyCron,
                onRescheduleCron,
                onRunResolve,
                onRunEnrich,
                onResolveQid,
                onMarkUnresolved,
                onBulkAccept,
                onLoadMore: () => setHistoryLimit((l) => l + 30),
                clearLog,
                flash,
                onHeroesAdded: () => {
                  // Attach popularity to the new/changed heroes now, not next week.
                  void refreshFameScores();
                  void recountCatalog(queryClient);
                  queryClient.invalidateQueries({ queryKey: ['statsPending'] });
                  queryClient.invalidateQueries({ queryKey: ['portraitsPending'] });
                },
              }}
              controls={{ buildIds, setBuildIds, busy, batchSize, setBatchSize, narrow }}
            />
          )}
          {domain === 'inbox' && <InboxLane flash={flash} />}
          {domain === 'audience' && (
            <AudienceLane
              narrow={narrow}
              onOpenReview={() => jumpTo('inbox', 'review')}
              onOpenPromote={() => jumpTo('publish', 'promote')}
            />
          )}
          {domain === 'publish' && (
            <PublishLane onOpenAcquisition={() => jumpTo('audience', 'acquisition')} />
          )}
        </CommandShell>
      </SkeletonProvider>
      {/* Foreground Build board lives at page level so the top-strip Stop can halt it. */}
      {buildIds ? (
        <BuildBoard
          heroIds={buildIds}
          flash={flash}
          onClose={() => {
            // A build run fills issue_count / movie data — rescore so the just-built
            // heroes get proper popularity immediately.
            void refreshFameScores();
            setBuildIds(null);
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // Pull-to-refresh spinner — pinned just below the floating nav (64 = TOPBAR_HEIGHT).
});
