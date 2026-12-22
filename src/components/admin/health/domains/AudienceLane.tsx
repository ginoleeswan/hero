// Audience lane — "how is the app doing with people": self-hosted traffic
// analytics, the visitor explorer (who / where / how / on what), the full
// activity history, acquisition, community engagement, and the client-error
// feed as sub-tabs of one read-only lane. Each sub-tab's query runs only while
// it's active; query keys match the old page-level ones so nothing else changes.
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useUrlTabState } from '../../../../hooks/useUrlTabState';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { SubTabs } from '../SubTabs';
import { Panel } from '../Panel';
import { LoadFailed, PillGroup } from '../ui';
import { TrafficDomain } from './TrafficDomain';
import { VisitorsDomain } from './VisitorsDomain';
import { ActivityHistoryDomain } from './ActivityHistoryDomain';
import { AcquisitionDomain } from './AcquisitionDomain';
import { CommunityDomain } from './CommunityDomain';
import { ErrorsDomain } from './ErrorsDomain';
import { fetchTrafficOverview } from '../../../../lib/db/traffic';
import { fetchCommunityOverview } from '../../../../lib/db/community';
import { fetchClientErrorOverview } from '../../../../lib/db/clientErrors';
import type { ActivityFilter } from '../../../../lib/db/activityFeed';
import type { SessionFilters, VisitorGroup } from '../../../../lib/db/audience';

export type AudienceSub =
  'traffic' | 'visitors' | 'activity' | 'acquisition' | 'community' | 'errors';

const RANGES = [
  { label: '7 days', value: 7 },
  { label: '28 days', value: 28 },
  { label: '90 days', value: 90 },
];

/** The sub-tabs a date range applies to. */
const RANGED: AudienceSub[] = ['traffic', 'visitors', 'acquisition'];

export function AudienceLane({
  narrow,
  onOpenReview,
  onOpenPromote,
}: {
  narrow: boolean;
  onOpenReview: () => void;
  /** Jump to Publish → Promote (the ad-link builder) from Acquisition. */
  onOpenPromote?: () => void;
}) {
  const [sub, setSub] = useUrlTabState<AudienceSub>('sub', 'traffic', [
    'traffic',
    'visitors',
    'activity',
    'acquisition',
    'community',
    'errors',
  ] as const);
  const router = useRouter();
  // Whose visits Visitors shows. In the URL so other pages can link to a group.
  const [group, setGroup] = useUrlTabState<VisitorGroup | 'audience'>('who', 'audience', [
    'audience',
    'people',
    'unsure',
    'you',
    'bots',
  ] as const);
  const openVisitors = (who: VisitorGroup) => router.setParams({ sub: 'visitors', who });
  const [trafficDays, setTrafficDays] = useState(28);
  const [activityKind, setActivityKind] = useState<ActivityFilter>('all');
  // Held here so a look at another sub-tab doesn't throw the filters away.
  const [visitorFilters, setVisitorFilters] = useState<SessionFilters>({});

  // Traffic and Acquisition both read admin_traffic_overview() — one shared query
  // (same key) powers both sub-tabs, so switching between them is instant.
  const trafficQ = useQuery({
    queryKey: ['trafficOverview', trafficDays],
    queryFn: () => fetchTrafficOverview(trafficDays),
    enabled: sub === 'traffic' || sub === 'acquisition',
    staleTime: 5 * 60_000,
    placeholderData: (prev) => prev, // keep the chart up while switching ranges
  });
  const communityQ = useQuery({
    queryKey: ['communityOverview'],
    queryFn: fetchCommunityOverview,
    enabled: sub === 'community',
    staleTime: 60_000,
  });
  const errorsQ = useQuery({
    queryKey: ['clientErrorOverview'],
    queryFn: () => fetchClientErrorOverview(7),
    enabled: sub === 'errors',
    staleTime: 60_000,
  });

  // One range for the three pages that have one, held up here so it is on screen
  // while they load and carries across when you switch between them.
  const [visitorsUpdating, setVisitorsUpdating] = useState(false);
  const range = RANGED.includes(sub) ? (
    <PillGroup
      label="Date range"
      options={RANGES}
      value={trafficDays}
      onChange={setTrafficDays}
      busy={sub === 'visitors' ? visitorsUpdating : trafficQ.isFetching && !!trafficQ.data}
    />
  ) : null;

  const failed = (what: string, retry: () => unknown): ReactNode => (
    <Panel>
      <LoadFailed inPanel what={what} onRetry={() => void retry()} />
    </Panel>
  );

  return (
    <>
      <SubTabs<AudienceSub>
        tabs={[
          {
            key: 'traffic',
            label: 'Traffic',
            blurb: 'How many people came, and what they looked at',
            icon: 'trending-up-outline',
          },
          {
            key: 'visitors',
            label: 'Visitors',
            blurb: 'Who came, from where, and how we know',
            icon: 'earth-outline',
          },
          {
            key: 'activity',
            label: 'Activity',
            blurb: 'Everything that happened, newest first',
            icon: 'time-outline',
          },
          {
            key: 'acquisition',
            label: 'Acquisition',
            blurb: 'Which links and campaigns brought people in',
            icon: 'magnet-outline',
          },
          {
            key: 'community',
            label: 'Community',
            blurb: 'Members, and what they do here',
            icon: 'people-outline',
          },
          {
            key: 'errors',
            label: 'Errors',
            blurb: 'What broke for visitors in the last week',
            icon: 'bug-outline',
          },
        ]}
        active={sub}
        onChange={setSub}
        action={range}
      />
      {(sub === 'traffic' || sub === 'acquisition') && trafficQ.isError && !trafficQ.data
        ? failed('the traffic figures', trafficQ.refetch)
        : null}
      {sub === 'traffic' && !trafficQ.isError ? (
        <View style={trafficQ.isPlaceholderData && styles.updating}>
          <TrafficDomain
            data={trafficQ.data ?? null}
            loading={trafficQ.isLoading}
            narrow={narrow}
            onOpenVisitors={openVisitors}
          />
        </View>
      ) : null}
      {sub === 'visitors' ? (
        <VisitorsDomain
          narrow={narrow}
          days={trafficDays}
          group={group}
          onGroup={setGroup}
          filters={visitorFilters}
          onFiltersChange={setVisitorFilters}
          onUpdating={setVisitorsUpdating}
        />
      ) : null}
      {sub === 'activity' ? (
        <ActivityHistoryDomain narrow={narrow} kind={activityKind} onKindChange={setActivityKind} />
      ) : null}
      {sub === 'acquisition' && !trafficQ.isError ? (
        <View style={trafficQ.isPlaceholderData && styles.updating}>
          <AcquisitionDomain
            data={trafficQ.data ?? null}
            loading={trafficQ.isLoading}
            narrow={narrow}
            onOpenPromote={onOpenPromote}
          />
        </View>
      ) : null}
      {sub === 'community' && communityQ.isError && !communityQ.data ? (
        failed('the community figures', communityQ.refetch)
      ) : sub === 'community' ? (
        <CommunityDomain
          data={communityQ.data ?? null}
          loading={communityQ.isLoading}
          narrow={narrow}
          onOpenReview={onOpenReview}
        />
      ) : null}
      {sub === 'errors' && errorsQ.isError && !errorsQ.data ? (
        failed('the error feed', errorsQ.refetch)
      ) : sub === 'errors' ? (
        <ErrorsDomain data={errorsQ.data ?? null} loading={errorsQ.isLoading} narrow={narrow} />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  updating: { opacity: 0.5 },
});
