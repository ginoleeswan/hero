// Audience › Visitors — who was on the site, from where, how they got here and
// on what. Reads admin_audience_breakdown() for the grouped view (countries,
// cities, sources, landings, devices, browsers, OS, languages, viewports,
// hour-of-day / weekday) and admin_audience_sessions() for the visits one by
// one. The group picker at the top decides whose visits the whole page is about;
// a tapped breakdown row narrows the list of visits further. The atlas
// (AudienceGlobe) draws the countries on a globe, with live beacons from a
// short-window sessions poll.
import { useEffect, lazy, Suspense, useMemo, useRef } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { COLORS } from '../../../../constants/colors';
import { Panel } from '../Panel';
import { DENSITY } from '../format';
import { Bento } from '../Bento';
import { Button, EmptyState, LoadMore, PillGroup, StatTile, LoadFailed } from '../ui';
import { GROUPS, whyText } from './audience/who';
import { SkRows, VisitorsSkeleton } from '../skeletons';
import { FilterBar } from './audience/FilterBar';
import { BreakdownList, type BreakdownRow } from './audience/BreakdownList';
import { HourBars } from './audience/HourBars';
import { SessionCard } from './audience/SessionCard';
import {
  fetchAudienceBreakdown,
  fetchAudienceSessions,
  countryName,
  type SessionFilters,
  type VisitorGroup,
  type SessionsPage,
} from '../../../../lib/db/audience';

// Lazy: the globe is the only three.js on this page, and three.js is 800 KB.
// Statically imported, Metro hoisted it into the web bundle's shared chunk, so
// every visitor downloaded it for a screen only the admin opens.
// It comes through `three/scenes` so every three.js screen shares one chunk.
const AudienceGlobe = lazy(() =>
  import('../../../three/scenes').then((m) => ({ default: m.AudienceGlobe })),
);

const HOUR_LABELS = Array.from({ length: 24 }, (_, h) => `${h}`);
const DOW_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SESSIONS_PAGE = 25;
const LIVE_WINDOW_MS = 5 * 60_000;
const LIVE_POLL_MS = 30_000;

const isLive = (sess: { lastAt: string }) =>
  Date.now() - new Date(sess.lastAt).getTime() <= LIVE_WINDOW_MS;
const pct = (n: number, d: number) => (d > 0 ? `${Math.round((n / d) * 100)}%` : '—');

/** Breakdown rows → tappable list rows. Pure; exported for tests. */
export function toRows(
  rows: { label: string; visitors: number; views?: number }[],
  keyOf: (label: string) => string = (l) => l,
): BreakdownRow[] {
  return rows.map((r) => ({
    key: keyOf(r.label),
    label: r.label,
    value: r.visitors,
    note: r.views != null ? `${r.views.toLocaleString()} views` : undefined,
  }));
}

export function VisitorsDomain({
  narrow,
  days,
  group,
  onGroup,
  filters,
  onFiltersChange,
  onUpdating,
}: {
  narrow: boolean;
  days: number;
  /** Whose visits: 'audience' is people and can't-tells. */
  group: VisitorGroup | 'audience';
  onGroup: (g: VisitorGroup | 'audience') => void;
  filters: SessionFilters;
  onFiltersChange: (f: SessionFilters) => void;
  /** A new date range is on its way; the lane marks the range it is for. */
  onUpdating: (updating: boolean) => void;
}) {
  const sessionsRef = useRef<View>(null);
  const setFilter = (k: keyof SessionFilters) => (v: string | null) =>
    onFiltersChange({ ...filters, [k]: v });
  const showSessions = () =>
    (sessionsRef.current as unknown as HTMLElement | null)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  const activeFilters = (Object.keys(filters) as (keyof SessionFilters)[]).filter(
    (k) => filters[k],
  );

  const { width } = useWindowDimensions();
  const who = group === 'audience' ? null : group;
  const breakdownQ = useQuery({
    queryKey: ['audienceBreakdown', days, who],
    queryFn: () => fetchAudienceBreakdown(days, who),
    staleTime: 5 * 60_000,
    placeholderData: (prev) => prev,
  });
  const updating = breakdownQ.isPlaceholderData;
  useEffect(() => {
    onUpdating(updating);
    return () => onUpdating(false);
  }, [updating, onUpdating]);
  const sessionsQ = useInfiniteQuery<SessionsPage | null, Error>({
    queryKey: ['audienceSessions', days, filters, who],
    queryFn: ({ pageParam }) =>
      fetchAudienceSessions({
        days,
        before: (pageParam as string | null) ?? null,
        limit: SESSIONS_PAGE,
        filters: { ...filters, who },
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last?.nextBefore ?? undefined,
    staleTime: 60_000,
  });
  // "Reading now" for the atlas: today's most recent sessions, kept if their
  // last view is inside the live window. Polls while the tab is open.
  const liveQ = useQuery({
    queryKey: ['audienceLive'],
    queryFn: () => fetchAudienceSessions({ days: 1, limit: 40 }),
    refetchInterval: LIVE_POLL_MS,
    staleTime: LIVE_POLL_MS,
  });
  const live = useMemo(() => (liveQ.data?.sessions ?? []).filter(isLive), [liveQ.data]);
  const sessions = useMemo(
    () => (sessionsQ.data?.pages ?? []).flatMap((p) => p?.sessions ?? []),
    [sessionsQ.data],
  );

  const data = breakdownQ.data ?? null;
  if (breakdownQ.isLoading && !data) return <VisitorsSkeleton narrow={narrow} />;
  if (breakdownQ.isError || (breakdownQ.isFetched && !data)) {
    return <LoadFailed what="the audience breakdown" onRetry={() => void breakdownQ.refetch()} />;
  }
  if (!data) return null;

  const { totals, newVsReturning: nvr } = data;
  const engaged = totals.sessions - totals.bounced;

  const countryRows: BreakdownRow[] = data.countries.map((c) => ({
    key: c.code,
    label: countryName(c.code),
    value: c.visitors,
    note: `${c.views.toLocaleString()} views`,
  }));
  const cityRows: BreakdownRow[] = data.cities.map((c) => ({
    key: `${c.code ?? ''}:${c.city}`,
    label: c.code ? `${c.city}, ${countryName(c.code)}` : c.city,
    value: c.visitors,
  }));
  const regionRows: BreakdownRow[] = data.regions.map((r) => ({
    key: `${r.code ?? ''}:${r.region}`,
    label: r.code ? `${r.region}, ${r.code}` : r.region,
    value: r.visitors,
  }));
  const sourceRows: BreakdownRow[] = data.sources.map((r) => ({
    key: r.source,
    label: [r.source, r.medium, r.campaign].filter(Boolean).join(' · '),
    value: r.visitors,
    note: `${pct(r.engaged, r.visitors)} engaged · ${r.signedIn} signed in`,
  }));
  const landingRows: BreakdownRow[] = data.landings.map((r) => ({
    key: r.path,
    label: r.path,
    value: r.sessions,
    note: `${pct(r.engaged, r.sessions)} stayed`,
  }));

  const filterChips = activeFilters.map((k) => {
    const v = filters[k] as string;
    return { key: k, label: k === 'country' ? countryName(v) : v };
  });

  // Hidden until the database can tell visitors apart.
  const groupPicker = (counts: typeof data.groups) =>
    counts ? (
      <PillGroup
        label="Whose visits"
        wrap
        busy={updating}
        value={group}
        onChange={onGroup}
        options={[
          { label: 'Audience', value: 'audience' as const, count: counts.people + counts.unsure },
          ...GROUPS.map((g) => ({ label: g.label, value: g.key, count: counts[g.key] })),
        ]}
      />
    ) : undefined;

  const sessionsPanel = (
    <Panel
      title="One by one"
      hint={
        filterChips.length > 0
          ? `Only ${filterChips.map((f) => f.label).join(' · ')}`
          : 'One row per browser. Open one to see the pages it visited.'
      }
      action={
        activeFilters.length > 0 ? (
          <Button
            size="sm"
            icon="close"
            label="Clear filters"
            onPress={() => onFiltersChange({})}
          />
        ) : undefined
      }
    >
      {sessionsQ.isLoading ? (
        <SkRows n={6} />
      ) : sessionsQ.isError && sessions.length === 0 ? (
        <LoadFailed inPanel what="the sessions" onRetry={() => void sessionsQ.refetch()} />
      ) : sessions.length === 0 ? (
        <EmptyState
          text={
            activeFilters.length > 0
              ? 'No sessions match those filters in this window.'
              : 'No sessions recorded in this window yet.'
          }
        />
      ) : (
        <View style={[s.sessions, !narrow && s.sessionsScroll]}>
          {sessions.map((sess) => (
            <SessionCard key={sess.sessionId} session={sess} narrow={narrow} />
          ))}
        </View>
      )}
      {sessionsQ.hasNextPage ? (
        <LoadMore
          onPress={() => void sessionsQ.fetchNextPage()}
          loading={sessionsQ.isFetchingNextPage}
          label="Load older sessions"
        />
      ) : null}
    </Panel>
  );

  // Six across where they fit, else two rows of three.
  const tile = width < 1200 ? s.tileThird : undefined;
  const words = GROUPS.find((g) => g.key === group);
  const groups = data.groups;

  return (
    <Bento>
      {/* Whose visits this page is about, and how they behaved */}
      <Panel
        title={words?.label ?? (groups ? 'Everyone but bots and you' : 'Everyone but bots')}
        hint={words?.means ?? 'People, and visits we can’t tell apart from one'}
        action={narrow ? undefined : groupPicker(groups)}
      >
        {narrow && groups ? <View style={s.picker}>{groupPicker(groups)}</View> : null}
        <View style={[s.tiles, updating && s.updating]}>
          <StatTile
            style={tile}
            label="Browsers"
            value={totals.sessions.toLocaleString()}
            tint={COLORS.navy}
          />
          <StatTile
            style={tile}
            label="First visit"
            value={pct(nvr.new, nvr.new + nvr.returning)}
            tint={COLORS.green}
          />
          <StatTile
            style={tile}
            label="Saw more than one page"
            value={pct(engaged, totals.sessions)}
            tint={COLORS.orange}
          />
          <StatTile
            style={tile}
            label="Pages each"
            value={Number(totals.avgViews).toFixed(1)}
            tint={COLORS.blue}
          />
          <StatTile
            style={tile}
            label="Minutes a visit"
            value={Number(totals.avgMinutes).toFixed(1)}
            tint={COLORS.blue}
          />
          <StatTile
            style={tile}
            label="Signed in"
            value={pct(totals.signedIn, totals.sessions)}
            tint={COLORS.orange}
          />
        </View>
      </Panel>

      {/* Who, one by one, beside how they got here */}
      <Bento.Row narrow={narrow} align="start">
        <View ref={sessionsRef} style={[s.anchor, s.main, narrow && s.natural]}>
          {sessionsPanel}
        </View>
        <View style={[s.side, narrow && s.natural]}>
          {data.reasons.length > 0 ? (
            <Panel title="How we know" hint="What put each one in this group">
              <BreakdownList
                rows={data.reasons.map((r) => ({
                  key: r.label,
                  label: whyText(r.label),
                  value: r.visitors,
                }))}
                empty=""
              />
            </Panel>
          ) : null}
          <Panel title="How they arrived" hint="Tap one to see only those visits">
            <BreakdownList
              rows={sourceRows}
              empty="No attribution yet — tag links or wait for referrals."
              selected={filters.source}
              onSelect={setFilter('source')}
            />
          </Panel>
          <Panel title="First page they saw">
            <BreakdownList rows={landingRows} empty="No landings yet." unit="sessions" />
          </Panel>
        </View>
      </Bento.Row>

      {/* Where from — on the globe, then as lists */}
      <Suspense fallback={<View style={s.globePending} />}>
        <AudienceGlobe
          countries={data.countries}
          live={live}
          botSessions={groups ? 0 : totals.botSessions}
          rangeDays={data.rangeDays}
          selected={filters.country ?? null}
          onSelect={setFilter('country')}
          narrow={narrow}
        />
      </Suspense>
      <Bento.Row narrow={narrow}>
        <Panel title="Countries" hint="Tap one to see only those visits" style={s.flex1}>
          <BreakdownList
            rows={countryRows}
            empty="No geo recorded yet."
            selected={filters.country}
            onSelect={setFilter('country')}
          />
        </Panel>
        <Panel title="Regions" style={s.flex1}>
          <BreakdownList rows={regionRows} empty="No region data yet." />
        </Panel>
        <Panel title="Cities" style={s.flex1}>
          <BreakdownList rows={cityRows} empty="No city data yet." />
        </Panel>
      </Bento.Row>

      {/* On what */}
      <Bento.Row narrow={narrow}>
        <Panel title="Devices" hint="Tap one to see only those visits" style={s.flex1}>
          <BreakdownList
            rows={toRows(data.devices)}
            empty="No device data yet."
            selected={filters.device}
            onSelect={setFilter('device')}
          />
        </Panel>
        <Panel title="Browsers" hint="Tap one to see only those visits" style={s.flex1}>
          <BreakdownList
            rows={toRows(data.browsers)}
            empty="No browser data yet."
            selected={filters.browser}
            onSelect={setFilter('browser')}
          />
        </Panel>
        <Panel title="Operating systems" style={s.flex1}>
          <BreakdownList rows={toRows(data.os)} empty="No OS data yet." />
        </Panel>
      </Bento.Row>

      {/* When */}
      <Bento.Row narrow={narrow}>
        <Panel title="Hour of day" hint="In UTC" style={s.flex15}>
          {data.hours.length === 0 ? (
            <EmptyState text="No views yet." />
          ) : (
            <HourBars
              values={data.hours.map((h) => h.visitors)}
              labels={HOUR_LABELS}
              labelEvery={narrow ? 6 : 3}
            />
          )}
        </Panel>
        <Panel title="Day of week" style={s.flex1}>
          {data.weekdays.length === 0 ? (
            <EmptyState text="No views yet." />
          ) : (
            <HourBars
              values={data.weekdays.map((d) => d.visitors)}
              labels={DOW_LABELS}
              tint={COLORS.navy}
            />
          )}
        </Panel>
      </Bento.Row>

      {/* The rest */}
      <Bento.Row narrow={narrow}>
        <Panel title="Sites that sent them" style={s.flex1}>
          <BreakdownList
            rows={data.referrers.map((r) => ({
              key: r.host,
              label: r.host,
              value: r.visitors,
              note: `${r.views.toLocaleString()} views`,
            }))}
            empty="No external referrers yet."
          />
        </Panel>
        <Panel title="Languages" style={s.flex1}>
          <BreakdownList rows={toRows(data.languages)} empty="No language data yet." />
        </Panel>
        <Panel title="Timezones" style={s.flex1}>
          <BreakdownList rows={toRows(data.timezones)} empty="No timezone data yet." />
        </Panel>
        <Panel title="Window sizes" hint="By where the layout changes" style={s.flex1}>
          <BreakdownList rows={toRows(data.screens)} empty="No viewport data yet." />
        </Panel>
      </Bento.Row>

      {filterChips.length > 0 ? (
        <FilterBar
          narrow={narrow}
          status={
            sessionsQ.isLoading
              ? 'loading'
              : sessionsQ.isError
                ? 'failed'
                : `${sessions.length}${sessionsQ.hasNextPage ? '+' : ''}`
          }
          filters={filterChips}
          onRemove={(k) => setFilter(k)(null)}
          onClear={() => onFiltersChange({})}
          onShow={showSessions}
        />
      ) : null}
    </Bento>
  );
}

const s = StyleSheet.create({
  // Holds the globe card's footprint while its chunk loads, so the lists below
  // don't jump up and back.
  globePending: { minHeight: 460, borderRadius: DENSITY.radius, backgroundColor: COLORS.deepNavy },
  flex1: { flex: 1 },
  flex15: { flex: 1.5 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  main: { flex: 1.6, minWidth: 0 },
  side: { flex: 1, minWidth: 0, gap: DENSITY.gap },
  natural: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  updating: { opacity: 0.5 },
  picker: { marginBottom: 10 },
  tileThird: { flexBasis: '30%' },
  // Clears the floating app bar when "See them" scrolls here on a phone.
  anchor: { scrollMarginTop: 84 } as object,
  sessions: { gap: 8 },
  // About as tall as the panels beside it, so the globe is not a long way down.
  sessionsScroll: { maxHeight: 760, overflowY: 'auto', overscrollBehavior: 'auto' } as object,
});
