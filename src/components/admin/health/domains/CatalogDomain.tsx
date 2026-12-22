import { View, Pressable, Animated, StyleSheet } from 'react-native';
import { Text } from '../../../ui/Text';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ACCENT_INK, COLORS } from '../../../../constants/colors';
import { Panel } from '../Panel';
import { Bento } from '../Bento';
import { HeroThumb } from '../atoms';
import { Donut, BarRow } from '../charts';
import { LoadFailed, PillGroup } from '../ui';
import { SkBarList, SkBars, SkPanel, SkRows } from '../skeletons';
import {
  CC,
  DENSITY,
  paperInk,
  pct,
  healthColor,
  METRICS,
  WORKLIST_LABEL,
  type MetricDef,
} from '../format';
import {
  GAP_PAGE_SIZE,
  publisherLabel,
  type CatalogHealth,
  type CoverageMetric,
  type PublisherCoverage,
  type GapPage,
  type Distributions,
} from '../../../../lib/db/catalogHealth';

// ── Coverage row (tappable → drives the worklist) ─────────────────────────────
function CoverageRow({
  def,
  have,
  total,
  anim,
  active,
  onPress,
  compact,
}: {
  def: MetricDef;
  have: number;
  total: number;
  anim: Animated.Value;
  active: boolean;
  onPress?: () => void;
  compact?: boolean;
}) {
  const p = pct(have, total);
  const gap = total - have;
  const width = anim.interpolate({ inputRange: [0, 1], outputRange: ['0%', `${p}%`] });
  const tappable = !!onPress;
  return (
    <Pressable
      onPress={onPress}
      disabled={!tappable}
      style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
        [
          styles.covRow,
          compact && styles.covRowNarrow,
          active && styles.covRowActive,
          hovered && tappable && styles.covRowHover,
        ] as object
      }
    >
      <View style={[styles.covDot, { backgroundColor: def.tint }]} />
      <View style={styles.covMain}>
        <View style={styles.covHead}>
          <Text style={styles.covLabel}>
            {def.label}
            {gap === 0 && <Text style={styles.covDone}> ✓</Text>}
          </Text>
          <Text style={[styles.covPctNum, { color: paperInk(def.tint) }]}>{p}%</Text>
        </View>
        <View style={styles.covTrack}>
          <Animated.View style={[styles.covFill, { width, backgroundColor: def.tint }]} />
        </View>
        <View style={styles.covFoot}>
          <Text style={styles.covBlurb}>{def.blurb}</Text>
          <Text style={styles.covGap}>
            {gap > 0 ? `${gap.toLocaleString()} missing` : 'fully covered'}
          </Text>
        </View>
      </View>
      {tappable && (
        <Ionicons
          name="chevron-forward"
          size={16}
          color={active ? def.tint : 'rgba(41,60,67,0.25)'}
          style={{ marginLeft: 4 }}
        />
      )}
    </Pressable>
  );
}

// One publisher sub-table (header + rows) — rendered twice side-by-side on wide.
// Rows are tappable → drill into that publisher's backfill queue.
function PublisherTable({
  rows,
  onPick,
}: {
  rows: PublisherCoverage[];
  onPick: (publisher: string) => void;
}) {
  const cell = (val: number) => (
    <View style={styles.pubCellPct}>
      <View style={[styles.heat, { backgroundColor: healthColor(val) + '22' }]}>
        <Text style={[styles.heatText, { color: paperInk(healthColor(val)) }]}>{val}%</Text>
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.pubHeadRow}>
        <Text style={[styles.pubCellName, styles.pubHeadText]}>Publisher</Text>
        <Text style={[styles.pubCellNum, styles.pubHeadText]}>Heroes</Text>
        <Text style={[styles.pubCellPct, styles.pubHeadText]}>Portrait</Text>
        <Text style={[styles.pubCellPct, styles.pubHeadText]}>Summary</Text>
        <Text style={[styles.pubCellPct, styles.pubHeadText]}>Stats</Text>
      </View>
      {rows.map((p) => (
        <Pressable
          key={p.publisher}
          onPress={() => onPick(p.publisher)}
          style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
            [styles.pubRow, hovered && styles.pubRowHover] as object
          }
        >
          <Text style={styles.pubCellName} numberOfLines={1}>
            {publisherLabel(p.publisher)}
          </Text>
          <Text style={styles.pubCellNum}>{p.total.toLocaleString()}</Text>
          {cell(pct(p.portrait, p.total))}
          {cell(pct(p.summary, p.total))}
          {cell(pct(p.stats, p.total))}
        </Pressable>
      ))}
    </View>
  );
}

// Labelled heat pill — the mobile stand-in for a heatmap cell.
function HeatPill({ label, val }: { label: string; val: number }) {
  const c = healthColor(val);
  return (
    <View style={styles.heatPill}>
      <Text style={styles.heatPillLabel}>{label}</Text>
      <View style={[styles.heatPillVal, { backgroundColor: c + '22' }]}>
        <Text style={[styles.heatPillNum, { color: paperInk(c) }]}>{val}%</Text>
      </View>
    </View>
  );
}

// Mobile publisher coverage as a stacked card (replaces the wide heatmap table
// on narrow screens, where the fixed columns would overflow horizontally).
function PublisherCard({
  row,
  onPick,
}: {
  row: PublisherCoverage;
  onPick: (publisher: string) => void;
}) {
  return (
    <Pressable onPress={() => onPick(row.publisher)} style={styles.pubCard}>
      <View style={styles.pubCardHead}>
        <Text style={styles.pubCardName} numberOfLines={1}>
          {publisherLabel(row.publisher)}
        </Text>
        <Text style={styles.pubCardCount}>{row.total.toLocaleString()} heroes</Text>
        <Ionicons name="chevron-forward" size={15} color="rgba(41,60,67,0.3)" />
      </View>
      <View style={styles.pubCardHeats}>
        <HeatPill label="Portrait" val={pct(row.portrait, row.total)} />
        <HeatPill label="Summary" val={pct(row.summary, row.total)} />
        <HeatPill label="Stats" val={pct(row.stats, row.total)} />
      </View>
    </Pressable>
  );
}

const ALL_PUBLISHERS = '';
/** How many publishers get a one-tap filter above the queue. */
const QUICK_PUBLISHERS = 6;

export function CatalogDomain({
  h,
  healthFailed,
  onRetryHealth,
  gaps,
  gapsLoading,
  gapsUpdating,
  gapsFailed,
  onRetryGaps,
  dist,
  distFailed,
  onRetryDist,
  metric,
  page,
  setPage,
  pubFilter,
  onFilter,
  anim,
  narrow,
  sub = 'coverage',
}: {
  h?: CatalogHealth;
  healthFailed: boolean;
  onRetryHealth: () => void;
  gaps?: GapPage;
  /** Nothing to show yet. */
  gapsLoading: boolean;
  /** The previous list is still up while the one just asked for loads. */
  gapsUpdating: boolean;
  gapsFailed: boolean;
  onRetryGaps: () => void;
  dist?: Distributions;
  distFailed: boolean;
  onRetryDist: () => void;
  metric: CoverageMetric;
  page: number;
  setPage: (fn: (p: number) => number) => void;
  pubFilter: string | null;
  /** Point the queue at another metric and/or publisher. */
  onFilter: (next: { metric?: CoverageMetric; publisher?: string | null }) => void;
  anim: Animated.Value;
  narrow: boolean;
  sub?: 'coverage' | 'distributions';
}) {
  const router = useRouter();

  const align = dist?.alignment;
  const alignTotal = align ? align.good + align.bad + align.neutral + align.unknown : 0;
  const alignment = align
    ? [
        { label: 'Heroes', value: align.good, color: COLORS.green },
        { label: 'Villains', value: align.bad, color: COLORS.red },
        { label: 'Neutral', value: align.neutral, color: COLORS.yellow },
        { label: 'Unknown', value: align.unknown, color: CC.muted },
      ]
    : [];
  const histMax = dist ? Math.max(1, ...dist.power_hist.map((b) => b.n)) : 1;
  const pubMax = h && h.byPublisher.length ? h.byPublisher[0].total : 1;

  // The biggest publishers, plus whichever one is on even when it is a small one.
  const quick = (h?.byPublisher ?? []).slice(0, QUICK_PUBLISHERS).map((p) => p.publisher);
  if (pubFilter && !quick.includes(pubFilter)) quick.push(pubFilter);
  const publisherOptions = [
    { label: 'All publishers', value: ALL_PUBLISHERS },
    ...quick.map((p) => ({ label: publisherLabel(p), value: p })),
  ];

  return (
    <>
      {/* ── Coverage + Backfill queue ── */}
      {sub === 'coverage' ? (
        <Bento.Row narrow={narrow} align="start">
          <Panel
            title="Coverage"
            hint="Weakest first. Tap one to load its queue."
            style={[styles.coverage, narrow && styles.coverageNarrow] as object}
          >
            {h ? (
              [...METRICS]
                .sort((a, b) => pct(h.metrics[a.key], h.total) - pct(h.metrics[b.key], h.total))
                .map((def) => (
                  <CoverageRow
                    key={def.key}
                    def={def}
                    have={h.metrics[def.key]}
                    total={h.total}
                    anim={anim}
                    compact={narrow}
                    active={def.worklist === metric}
                    onPress={def.worklist ? () => onFilter({ metric: def.worklist }) : undefined}
                  />
                ))
            ) : healthFailed ? (
              <LoadFailed inPanel what="the coverage totals" onRetry={onRetryHealth} />
            ) : (
              <SkBarList n={5} />
            )}
          </Panel>

          <Panel title="Backfill queue" hint="Most-viewed characters first" style={styles.queue}>
            <PillGroup
              label="Missing"
              variant="solid"
              busy={gapsUpdating}
              value={metric}
              onChange={(m) => onFilter({ metric: m })}
              options={(Object.keys(WORKLIST_LABEL) as CoverageMetric[]).map((m) => {
                const def = METRICS.find((d) => d.worklist === m)!;
                return {
                  label: WORKLIST_LABEL[m],
                  value: m,
                  count: h ? h.total - h.metrics[def.key] : undefined,
                };
              })}
            />
            <PillGroup
              label="Publisher"
              style={styles.publishers}
              value={pubFilter ?? ALL_PUBLISHERS}
              onChange={(p) => onFilter({ publisher: p === ALL_PUBLISHERS ? null : p })}
              options={publisherOptions}
              wrap
            />

            {gapsLoading ? (
              <SkRows n={10} />
            ) : gapsFailed || !gaps ? (
              <LoadFailed inPanel what="this queue" onRetry={onRetryGaps} />
            ) : gaps.heroes.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="checkmark-done-circle" size={40} color={COLORS.green} />
                <Text style={styles.emptyText}>
                  {pubFilter
                    ? `Queue clear: every ${publisherLabel(pubFilter)} character has this.`
                    : 'Queue clear: every character has this.'}
                </Text>
              </View>
            ) : (
              <View style={gapsUpdating && styles.updating}>
                {gaps.heroes.map((hero, i) => (
                  <Pressable
                    key={hero.id}
                    onPress={() => router.push(`/character/${hero.id}`)}
                    style={({ hovered }: { pressed: boolean; hovered?: boolean }) =>
                      [styles.gapRow, hovered && styles.gapRowHover] as object
                    }
                  >
                    <Text style={styles.gapRank}>{page * GAP_PAGE_SIZE + i + 1}</Text>
                    <HeroThumb uri={hero.image_url} width={38} height={48} radius={8} />
                    <View style={styles.gapInfo}>
                      <Text style={styles.gapName} numberOfLines={1}>
                        {hero.name}
                      </Text>
                      <View style={styles.gapSub}>
                        <View style={styles.pubChip}>
                          <Text style={styles.pubChipText} numberOfLines={1}>
                            {hero.publisher ?? 'No publisher'}
                          </Text>
                        </View>
                        {hero.issue_count != null && (
                          <Text style={styles.gapApps}>
                            {hero.issue_count.toLocaleString()} apps
                          </Text>
                        )}
                      </View>
                    </View>
                    <Ionicons name="open-outline" size={16} color="rgba(41,60,67,0.3)" />
                  </Pressable>
                ))}
                <View style={styles.pager}>
                  <Pressable
                    disabled={page === 0 || gapsUpdating}
                    onPress={() => setPage((p) => Math.max(0, p - 1))}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel="Previous page"
                    style={[styles.pageBtn, page === 0 && styles.pageBtnOff]}
                  >
                    <Ionicons name="arrow-back" size={15} color="#fff" />
                  </Pressable>
                  <Text style={styles.pageInfo}>
                    {gapsUpdating
                      ? 'Loading…'
                      : `${(page * GAP_PAGE_SIZE + 1).toLocaleString()}–${Math.min(
                          (page + 1) * GAP_PAGE_SIZE,
                          gaps.total,
                        ).toLocaleString()} of ${gaps.total.toLocaleString()}`}
                  </Text>
                  <Pressable
                    disabled={(page + 1) * GAP_PAGE_SIZE >= gaps.total || gapsUpdating}
                    onPress={() => setPage((p) => p + 1)}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel="Next page"
                    style={[
                      styles.pageBtn,
                      (page + 1) * GAP_PAGE_SIZE >= gaps.total && styles.pageBtnOff,
                    ]}
                  >
                    <Ionicons name="arrow-forward" size={15} color="#fff" />
                  </Pressable>
                </View>
              </View>
            )}
          </Panel>
        </Bento.Row>
      ) : null}

      {/* ── Distributions: Alignment + Power + Largest publishers ── */}
      {sub === 'distributions' && !dist ? (
        distFailed ? (
          <Panel title="Distributions">
            <LoadFailed inPanel what="the distributions" onRetry={onRetryDist} />
          </Panel>
        ) : (
          <Bento.Row narrow={narrow}>
            <View style={[styles.stack, narrow && styles.natural]}>
              <SkPanel>
                <SkBarList n={4} />
              </SkPanel>
              <SkPanel>
                <SkBars n={6} height={150} />
              </SkPanel>
            </View>
            {narrow ? null : (
              <SkPanel style={styles.third}>
                <SkBarList n={8} />
              </SkPanel>
            )}
          </Bento.Row>
        )
      ) : null}
      {sub === 'distributions' && dist && (
        <Bento.Row narrow={narrow}>
          <View style={[styles.stack, narrow && styles.natural]}>
            {/* Alignment */}
            <Panel title="Alignment" hint="Heroes against villains">
              {narrow ? (
                <View style={styles.barList}>
                  {alignment.map((s) => (
                    <BarRow
                      key={s.label}
                      label={s.label}
                      value={s.value}
                      max={alignTotal}
                      color={s.color}
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.donutWrap}>
                  <Donut total={alignTotal} segments={alignment} />
                  <View style={styles.legend}>
                    {alignment.map((s) => (
                      <View key={s.label} style={styles.legendRow}>
                        <View style={[styles.legendDot, { backgroundColor: s.color }]} />
                        <Text style={styles.legendLabel}>{s.label}</Text>
                        <Text style={styles.legendVal}>{s.value.toLocaleString()}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </Panel>

            {/* Power distribution */}
            <Panel
              title="Power distribution"
              hint="Characters by total powerstats, out of 600"
              style={styles.power}
            >
              {narrow ? (
                <View style={styles.barList}>
                  {dist.power_hist.map((b) => (
                    <BarRow
                      key={b.label}
                      label={b.label}
                      value={b.n}
                      max={histMax}
                      color={COLORS.orange}
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.histRow}>
                  {dist.power_hist.map((b) => (
                    <View key={b.label} style={styles.histCol}>
                      <Text style={styles.histN}>{b.n}</Text>
                      <View style={styles.histTrack}>
                        <View
                          style={[
                            styles.histBar,
                            { height: `${Math.round((b.n / histMax) * 100)}%` },
                          ]}
                        />
                      </View>
                      <Text style={styles.histLabel}>{b.label}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Panel>
          </View>

          {/* Largest publishers — redundant with Coverage-by-publisher on mobile */}
          {!narrow && h && (
            <Panel title="Largest publishers" hint="By number of characters" style={styles.third}>
              <View style={styles.barList}>
                {h.byPublisher.slice(0, 8).map((p) => (
                  <BarRow
                    key={p.publisher}
                    label={publisherLabel(p.publisher)}
                    value={p.total}
                    max={pubMax}
                    color={COLORS.blue}
                  />
                ))}
              </View>
            </Panel>
          )}
        </Bento.Row>
      )}

      {/* ── Coverage by publisher heatmap ── */}
      {sub === 'distributions' && !h ? (
        <Panel title="Coverage by publisher">
          {healthFailed ? (
            <LoadFailed inPanel what="the publisher totals" onRetry={onRetryHealth} />
          ) : (
            <SkRows n={8} thumb={false} />
          )}
        </Panel>
      ) : null}
      {sub === 'distributions' && h && h.byPublisher.length > 0 && (
        <Bento.Row narrow={narrow}>
          <Panel
            title="Coverage by publisher"
            hint={`The ${h.byPublisher.length} biggest. Tap one to see what it is missing.`}
            style={styles.third}
          >
            {narrow ? (
              <View style={styles.pubCards}>
                {h.byPublisher.map((p) => (
                  <PublisherCard
                    key={p.publisher}
                    row={p}
                    onPick={(p) => onFilter({ publisher: p })}
                  />
                ))}
              </View>
            ) : (
              <View style={styles.pubSplit}>
                <PublisherTable
                  rows={h.byPublisher.slice(0, Math.ceil(h.byPublisher.length / 2))}
                  onPick={(p) => onFilter({ publisher: p })}
                />
                <View style={styles.pubSplitDivider} />
                <PublisherTable
                  rows={h.byPublisher.slice(Math.ceil(h.byPublisher.length / 2))}
                  onPick={(p) => onFilter({ publisher: p })}
                />
              </View>
            )}
          </Panel>
        </Bento.Row>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  // Stays beside the queue while it scrolls: it is what steers the queue.
  coverage: { width: 360, flexGrow: 0, flexShrink: 0, position: 'sticky', top: 0 } as object,
  coverageNarrow: { width: 'auto', position: 'relative' } as object,
  queue: { flex: 1 },
  publishers: { marginTop: 10, marginBottom: 12, alignSelf: 'flex-start' },
  updating: { opacity: 0.45 },
  third: { flex: 1 },
  stack: { flex: 1.25, minWidth: 0, gap: DENSITY.gap },
  natural: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' },
  power: { flexGrow: 1 },
  // Coverage rows
  covRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginHorizontal: -10,
    borderRadius: 14,
  },
  covRowNarrow: { paddingVertical: 8, gap: 10 },
  covRowActive: { backgroundColor: 'rgba(231,115,51,0.06)' },
  covRowHover: { backgroundColor: 'rgba(41,60,67,0.04)' },
  covDot: { width: 10, height: 10, borderRadius: 10, marginTop: 2, alignSelf: 'flex-start' },
  covMain: { flex: 1, gap: 6 },
  covHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  covLabel: { fontFamily: 'Nunito_700Bold', fontSize: 15, color: COLORS.black },
  covDone: { color: ACCENT_INK.green },
  covPctNum: { fontFamily: 'Flame-Regular', fontSize: 20 },
  covTrack: { height: 9, borderRadius: 5, backgroundColor: '#efe6d6', overflow: 'hidden' },
  covFill: { height: 9, borderRadius: 5 },
  covFoot: { flexDirection: 'row', justifyContent: 'space-between' },
  covBlurb: { fontFamily: 'Nunito_400Regular', fontSize: 12, color: CC.muted },
  covGap: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: COLORS.navy },

  // Queue
  empty: { alignItems: 'center', gap: 10, paddingVertical: 36 },
  emptyText: { fontFamily: 'Nunito_700Bold', fontSize: 14, color: CC.muted },

  gapRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 9,
    paddingHorizontal: 8,
    marginHorizontal: -8,
    borderRadius: 12,
  },
  gapRowHover: { backgroundColor: 'rgba(41,60,67,0.04)' },
  gapRank: {
    width: 26,
    fontFamily: 'Flame-Regular',
    fontSize: 15,
    color: 'rgba(41,60,67,0.35)',
    textAlign: 'center',
  },
  gapInfo: { flex: 1, gap: 4, minWidth: 0 },
  gapName: { fontFamily: 'Nunito_700Bold', fontSize: 14, color: COLORS.black },
  gapSub: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pubChip: {
    backgroundColor: '#efe6d6',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    maxWidth: 160,
  },
  pubChipText: { fontFamily: 'Nunito_700Bold', fontSize: 11, color: COLORS.navy },
  gapApps: { fontFamily: 'Nunito_400Regular', fontSize: 12, color: CC.muted },

  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#f1ece2',
  },
  pageBtn: {
    width: 38,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnOff: { opacity: 0.3 },
  pageInfo: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: CC.muted },

  // Charts / distributions
  barList: { gap: 10, marginTop: 8 },
  donutWrap: { flexDirection: 'row', alignItems: 'center', gap: 18, marginTop: 8 },
  legend: { flex: 1, gap: 8 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendDot: { width: 10, height: 10, borderRadius: 10 },
  legendLabel: { flex: 1, fontFamily: 'Nunito_700Bold', fontSize: 13, color: COLORS.black },
  legendVal: { fontFamily: 'Nunito_400Regular', fontSize: 13, color: CC.muted },
  histRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 10 },
  histCol: { flex: 1, alignItems: 'center', gap: 6 },
  histN: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: COLORS.navy },
  histTrack: {
    width: '100%',
    height: 120,
    backgroundColor: '#f6f0e6',
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  histBar: { width: '100%', backgroundColor: COLORS.orange, borderRadius: 8 },
  histLabel: { fontFamily: 'Nunito_400Regular', fontSize: 10, color: CC.muted },

  // Publisher heatmap
  pubSplit: { flexDirection: 'row', gap: 28 },
  pubSplitDivider: { width: 1, backgroundColor: '#efe6d6' },
  pubCards: { gap: 10, marginTop: 4 },
  pubHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#efe6d6',
    marginTop: 4,
  },
  pubHeadText: {
    color: CC.muted,
    fontFamily: 'Nunito_700Bold',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  pubCellName: { flex: 1, fontFamily: 'Nunito_700Bold', fontSize: 13, color: COLORS.black },
  pubCellNum: {
    width: 70,
    textAlign: 'right',
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    color: COLORS.navy,
  },
  pubCellPct: { width: 82, alignItems: 'flex-end', textAlign: 'right' } as object,
  pubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f6f0e6',
  },
  pubRowHover: { backgroundColor: 'rgba(231,115,51,0.06)' },
  heat: {
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 3,
    minWidth: 46,
    alignItems: 'center',
  },
  heatText: { fontFamily: 'Nunito_700Bold', fontSize: 12 },
  heatPill: { flex: 1, alignItems: 'center', gap: 4 },
  heatPillLabel: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 10,
    letterSpacing: 0.4,
    color: CC.muted,
    textTransform: 'uppercase',
  },
  heatPillVal: {
    alignSelf: 'stretch',
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
  },
  heatPillNum: { fontFamily: 'Nunito_700Bold', fontSize: 13 },
  pubCard: {
    backgroundColor: '#faf6ee',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(41,60,67,0.06)',
    padding: 13,
    gap: 11,
  },
  pubCardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pubCardName: { flex: 1, fontFamily: 'Nunito_700Bold', fontSize: 15, color: COLORS.black },
  pubCardCount: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: CC.muted },
  pubCardHeats: { flexDirection: 'row', gap: 8 },
});
