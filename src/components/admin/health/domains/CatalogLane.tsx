// Catalog lane — everything about the catalogue's state: Coverage worklists,
// Distributions, Hygiene (search/re-enrich, duplicates, universe gaps), and
// Sources (per-provider coverage — provenance IS catalog health). Owns all its
// sub-tab + worklist state (formerly lifted into health.web.tsx); Review moved
// to the Inbox lane.
import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useUrlTabState } from '../../../../hooks/useUrlTabState';
import { type Animated, View, StyleSheet } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SubTabs } from '../SubTabs';
import { CatalogDomain } from './CatalogDomain';
import { SourcesDomain } from './SourcesDomain';
import { HeroConsole } from '../HeroConsole';
import { DuplicatesPanel } from '../DuplicatesPanel';
import { IntegrityPanel } from './IntegrityPanel';
import { UniverseGapsPanel } from '../UniverseGapsPanel';
import { recountCatalog } from '../hooks';
import {
  getCoverageGaps,
  getCatalogDistributions,
  fetchSourceCoverage,
  listUnbrandedHeroes,
  type CatalogHealth,
  type CoverageMetric,
} from '../../../../lib/db/catalogHealth';
import { DENSITY, WORKLIST_LABEL, type LogTone } from '../format';

export type CatalogSub = 'coverage' | 'distributions' | 'hygiene' | 'sources';

const isMetric = (v: unknown): v is CoverageMetric => typeof v === 'string' && v in WORKLIST_LABEL;

export function CatalogLane({
  h,
  healthFailed,
  onRetryHealth,
  narrow,
  anim,
  unbrandedCount,
  busy,
  onReenrich,
  flash,
}: {
  h?: CatalogHealth;
  healthFailed: boolean;
  onRetryHealth: () => void;
  narrow: boolean;
  anim: Animated.Value;
  /** How many heroes need a universe, for the Hygiene badge. */
  unbrandedCount: number;
  busy: string | null;
  onReenrich: (id: string, name: string) => void;
  flash: (msg: string, tone?: LogTone) => void;
}) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [sub, setSub] = useUrlTabState<CatalogSub>('sub', 'coverage', [
    'coverage',
    'distributions',
    'hygiene',
    'sources',
  ] as const);
  // What the queue is filtered by lives in the URL beside the sub-tab, so another
  // lane can link straight to it and a refresh or a look elsewhere keeps it.
  const params = useLocalSearchParams();
  const metric: CoverageMetric = isMetric(params.metric) ? params.metric : 'portrait';
  const pubFilter = typeof params.pub === 'string' && params.pub ? params.pub : null;
  const [page, setPage] = useState(0);

  const onFilter = (next: { metric?: CoverageMetric; publisher?: string | null }) => {
    setPage(0);
    router.setParams({
      sub: 'coverage',
      metric: next.metric ?? metric,
      pub: (next.publisher === undefined ? pubFilter : next.publisher) ?? undefined,
    } as Record<string, string | undefined>);
  };

  const gapsQ = useQuery({
    queryKey: ['coverageGaps', metric, page, pubFilter],
    queryFn: () => getCoverageGaps(metric, { page, publisher: pubFilter }),
    enabled: sub === 'coverage',
    staleTime: 60_000,
    placeholderData: (prev) => prev, // keep the list up while the next one loads
  });
  const distQ = useQuery({
    queryKey: ['distributions'],
    queryFn: getCatalogDistributions,
    enabled: sub === 'distributions',
    staleTime: 60_000,
  });
  const sourceCovQ = useQuery({
    queryKey: ['sourceCoverage'],
    queryFn: fetchSourceCoverage,
    enabled: sub === 'sources',
    staleTime: 5 * 60_000,
  });

  // Only Hygiene lists these; the badge has the count.
  const unbrandedQ = useQuery({
    queryKey: ['unbrandedHeroes'],
    queryFn: () => listUnbrandedHeroes(300),
    enabled: sub === 'hygiene',
  });

  return (
    <>
      <SubTabs<CatalogSub>
        tabs={[
          {
            key: 'coverage',
            label: 'Coverage',
            blurb: 'What is missing, and which characters to fix first',
            icon: 'stats-chart-outline',
          },
          {
            key: 'distributions',
            label: 'Distributions',
            blurb: 'What the catalogue is made of',
            icon: 'pie-chart-outline',
          },
          {
            key: 'hygiene',
            label: 'Hygiene',
            blurb: 'Find a character, and clean up duplicates and gaps',
            icon: 'git-merge-outline',
            badge: unbrandedCount,
          },
          {
            key: 'sources',
            label: 'Sources',
            blurb: 'How much each data source has supplied',
            icon: 'git-network-outline',
          },
        ]}
        active={sub}
        onChange={setSub}
      />
      {sub === 'coverage' || sub === 'distributions' ? (
        <CatalogDomain
          h={h}
          healthFailed={healthFailed}
          onRetryHealth={onRetryHealth}
          gaps={gapsQ.data}
          gapsLoading={gapsQ.isLoading}
          gapsUpdating={gapsQ.isPlaceholderData}
          gapsFailed={gapsQ.isError}
          onRetryGaps={() => void gapsQ.refetch()}
          dist={distQ.data}
          distFailed={distQ.isError}
          onRetryDist={() => void distQ.refetch()}
          metric={metric}
          page={page}
          setPage={setPage}
          pubFilter={pubFilter}
          onFilter={onFilter}
          anim={anim}
          narrow={narrow}
          sub={sub}
        />
      ) : null}
      {sub === 'hygiene' ? (
        <View style={styles.stack}>
          <HeroConsole busy={busy} onReenrich={onReenrich} />
          <IntegrityPanel />
          <DuplicatesPanel
            flash={flash}
            onChanged={() => {
              void recountCatalog(queryClient);
              queryClient.invalidateQueries({ queryKey: ['distributions'] });
              queryClient.invalidateQueries({ queryKey: ['backfillGaps'] });
            }}
          />
          <UniverseGapsPanel
            heroes={unbrandedQ.data ?? []}
            total={unbrandedCount}
            loading={unbrandedQ.isLoading}
            failed={unbrandedQ.isError && !unbrandedQ.data}
            onRetry={() => void unbrandedQ.refetch()}
            flash={flash}
            onChanged={() => {
              queryClient.invalidateQueries({ queryKey: ['unbrandedHeroes'] });
              queryClient.invalidateQueries({ queryKey: ['unbrandedCount'] });
              void recountCatalog(queryClient);
            }}
          />
        </View>
      ) : null}
      {sub === 'sources' ? (
        <SourcesDomain
          cov={sourceCovQ.data}
          failed={sourceCovQ.isError && !sourceCovQ.data}
          onRetry={() => void sourceCovQ.refetch()}
          narrow={narrow}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  stack: { gap: DENSITY.gap },
});
