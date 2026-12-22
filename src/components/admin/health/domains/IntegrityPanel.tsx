// Integrity panel — continuous data-quality invariant checks (Catalog →
// Hygiene). Each row is one corruption class from the 2026-07-16 famous-roster
// audit, watched forever instead of rediscovered by hand: green at zero, orange
// with the top offenders when something regresses. Read-only — fixes happen in
// the sibling panels (Duplicates, ComicVine review) or via re-enrichment.
import { View, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Text } from '../../../ui/Text';
import { Ionicons } from '@expo/vector-icons';
import { ACCENT_INK, COLORS } from '../../../../constants/colors';
import { CC } from '../format';
import { Panel } from '../Panel';
import { InfoTip } from '../InfoTip';
import { IconButton, LoadFailed } from '../ui';
import { SkRows } from '../skeletons';
import { fetchDataQuality } from '../../../../lib/db/dataQuality';

export function IntegrityPanel() {
  // A heavy scan, so it is kept for a while; Refresh re-runs it on demand.
  const q = useQuery({
    queryKey: ['dataQuality'],
    queryFn: fetchDataQuality,
    staleTime: 10 * 60_000,
    refetchOnWindowFocus: false,
  });
  const report = q.data;
  const dirty = report?.checks.filter((c) => c.count > 0).length ?? 0;

  return (
    <Panel
      title="Integrity"
      hint={
        !report
          ? 'Checks the whole catalogue for data problems'
          : q.isFetching
            ? 'Running the checks again…'
            : dirty === 0
              ? 'Every check passes'
              : `${dirty} check${dirty === 1 ? '' : 's'} need attention`
      }
      action={
        <View style={styles.actions}>
          <InfoTip text="Continuous invariant checks over the catalogue: stale enrichments (marked done but empty — they never re-fetch), cross-franchise collision drift (should stay zero; growth means the publisher gate leaked), gaps on famous characters, and same-name-same-publisher duplicates. Green means the invariant holds; tap refresh after fixing." />
          <IconButton
            icon="refresh"
            onPress={() => void q.refetch()}
            disabled={q.isFetching}
            accessibilityLabel="Run the integrity checks again"
          />
        </View>
      }
    >
      {q.isLoading ? (
        <SkRows n={5} thumb={false} />
      ) : !report ? (
        <LoadFailed inPanel what="the integrity checks" onRetry={() => void q.refetch()} />
      ) : (
        <View style={styles.list}>
          {report.checks.map((c) => {
            const ok = c.count === 0;
            return (
              <View key={c.key} style={styles.row}>
                <Ionicons
                  name={ok ? 'checkmark-circle' : 'alert-circle'}
                  size={16}
                  color={ok ? COLORS.green : COLORS.orange}
                />
                <View style={styles.body}>
                  <Text style={styles.label}>
                    {c.label}
                    <Text style={[styles.count, !ok && styles.countBad]}>
                      {'  '}
                      {c.count.toLocaleString()}
                    </Text>
                  </Text>
                  {!ok && c.sample.length > 0 ? (
                    <Text style={styles.sample} numberOfLines={2}>
                      {c.sample.map((s) => s.name).join(' · ')}
                    </Text>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </Panel>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  list: { gap: 2 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(41,60,67,0.06)',
  },
  body: { flex: 1, minWidth: 0, gap: 1 },
  label: { fontFamily: 'Nunito_700Bold', fontSize: 13, color: COLORS.navy },
  count: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 12.5,
    color: ACCENT_INK.green,
    fontVariant: ['tabular-nums'],
  },
  countBad: { color: ACCENT_INK.orange },
  sample: { fontFamily: 'Nunito_400Regular', fontSize: 11.5, color: CC.muted, lineHeight: 15 },
});
